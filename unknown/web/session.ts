/**
 * One player, one save file, twenty-one environments.
 *
 * The session owns everything that persists and nothing that is drawn. It is
 * also where the two promises the design makes to the player are actually
 * kept: that an environment which has become unwinnable ends at once instead
 * of wasting their time, and that an abandoned attempt leaves its sentence
 * behind where they can read it.
 */

import { ENVIRONMENTS } from '../content';
import {
  act,
  canLeave,
  commit,
  start,
  wait,
  type ActResult,
  type EnvState,
} from '../engine/engine';
import { stillWinnable } from '../engine/solve';
import {
  emptyMemory,
  recordClear,
  recordFailure,
  type WorldMemory,
} from '../engine/memory';
import { prepare } from '../engine/world';
import type { EnvironmentSpec } from '../engine/schema';
import type { Channel, Verb } from '../engine/verbs';

const SAVE_KEY = 'unknown.save.v1';

export interface LogEvent {
  t: number;
  env: string;
  kind: 'act' | 'wait' | 'refuse' | 'solve' | 'fail' | 'enter' | 'leave' | 'reset';
  prop?: string;
  channel?: Channel;
  verb?: Verb;
  word: string;
  beats: number;
}

export interface StepOutcome extends ActResult {
  /** True when this verb erased the one before it. */
  cancelled: boolean;
}

interface SaveFile {
  memory: WorldMemory;
  index: number;
  bellSpent: boolean;
}

export class Session {
  memory: WorldMemory = emptyMemory();
  index = 0;
  spec: EnvironmentSpec;
  state: EnvState;
  bellSpent = false;
  readonly log: LogEvent[] = [];
  private readonly started = Date.now();

  constructor(private readonly tracing = false) {
    this.load();
    this.spec = prepare(ENVIRONMENTS[this.index]!, this.memory);
    this.state = start(this.spec, this.memory);
    this.record('enter');
  }

  get total(): number {
    return ENVIRONMENTS.length;
  }

  /** Environments the player may return to: everything cleared, plus this one. */
  get visitable(): { index: number; id: string; plaque: string | null }[] {
    return ENVIRONMENTS.map((e, i) => ({ index: i, id: e.id, plaque: e.plaque })).filter(
      (e) => e.index <= this.index,
    );
  }

  private record(kind: LogEvent['kind'], extra: Partial<LogEvent> = {}): void {
    if (!this.tracing) return;
    this.log.push({
      t: Date.now() - this.started,
      env: this.spec.id,
      kind,
      word: this.state ? this.state.word.join('') : '',
      beats: this.state ? this.state.beats : 0,
      ...extra,
    });
  }

  private after(result: ActResult, previousWordLength: number): StepOutcome {
    this.state = result.state;

    // An environment can be spoiled beyond repair — a pane broken that was the
    // only way to say 7. Checking costs a short search and only runs when
    // something irreversible has just happened.
    if (!this.state.solved && !this.state.failed && result.emitted !== null) {
      const anyBroken = Object.values(this.state.props).some((p) => p.broken);
      if (anyBroken && !stillWinnable(this.spec, this.state)) {
        this.state = { ...this.state, failed: 'unspeakable' };
      }
    }

    const cancelled = result.emitted !== null && result.state.word.length < previousWordLength;
    if (result.refusal) this.record('refuse', { prop: result.state.envId });
    else if (result.emitted !== null) {
      this.record(result.emitted === 0 ? 'wait' : 'act', { verb: result.emitted });
    }
    if (result.justSolved) this.record('solve');
    if (this.state.failed) this.record('fail');

    return { ...result, state: this.state, cancelled };
  }

  act(propId: string, channel: Channel): StepOutcome {
    const before = this.state.word.length;
    return this.after(act(this.spec, this.state, propId, channel), before);
  }

  wait(): StepOutcome {
    const before = this.state.word.length;
    return this.after(wait(this.spec, this.state), before);
  }

  canLeave(): boolean {
    return canLeave(this.state);
  }

  /** Step through the way out. Everything that persists is written here. */
  leave(): boolean {
    if (!this.canLeave()) return false;
    commit(this.spec, this.state, this.memory, 'cleared');
    recordClear(this.memory, this.spec.id, this.state.spoken);
    this.record('leave');
    this.enter(Math.min(this.index + 1, ENVIRONMENTS.length - 1));
    return true;
  }

  /** Start the current environment again, keeping what it learned about you. */
  reset(abandoned: boolean): void {
    if (abandoned) recordFailure(this.memory, this.spec.id, this.state.word);
    commit(this.spec, this.state, this.memory, 'reset');
    this.record('reset');
    this.enter(this.index);
  }

  enter(index: number): void {
    this.index = index;
    this.spec = prepare(ENVIRONMENTS[index]!, this.memory);
    this.state = start(this.spec, this.memory);
    this.save();
    this.record('enter');
  }

  /* --- persistence ------------------------------------------------------- */

  save(): void {
    try {
      const file: SaveFile = { memory: this.memory, index: this.index, bellSpent: this.bellSpent };
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(file));
    } catch {
      // A player in a private window still gets a whole game, just not a
      // second sitting. Losing the save is not worth interrupting them for.
    }
  }

  private load(): void {
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const file = JSON.parse(raw) as SaveFile;
      this.memory = { ...emptyMemory(), ...file.memory };
      this.index = Math.min(Math.max(0, file.index ?? 0), ENVIRONMENTS.length - 1);
      this.bellSpent = file.bellSpent === true;
    } catch {
      this.memory = emptyMemory();
      this.index = 0;
    }
  }

  forget(): void {
    try {
      window.localStorage.removeItem(SAVE_KEY);
    } catch {
      /* nothing to clear */
    }
    this.memory = emptyMemory();
    this.bellSpent = false;
    this.enter(0);
  }

  /* --- blind playtest ---------------------------------------------------- */

  /**
   * A per-environment summary of what actually happened to a tester who was
   * told nothing. The interesting column is `firstPrefix`: how long someone
   * flailed before their first action was the right first action. A high
   * number with a low attempt count means opaque; a low number with a high
   * attempt count means they understood it and the environment was still
   * fighting them.
   */
  playtestSummary(): Record<string, unknown>[] {
    const byEnv = new Map<string, LogEvent[]>();
    for (const e of this.log) {
      const list = byEnv.get(e.env) ?? [];
      list.push(e);
      byEnv.set(e.env, list);
    }
    return [...byEnv.entries()].map(([env, events]) => {
      const acts = events.filter((e) => e.kind === 'act');
      const target =
        ENVIRONMENTS.find((x) => x.id === env)?.target ?? '';
      const firstPrefix = acts.findIndex((e) => target.startsWith(e.word) && e.word.length > 0);
      return {
        env,
        attempts: events.filter((e) => e.kind === 'reset').length + 1,
        seconds: Math.round(((events[events.length - 1]?.t ?? 0) - (events[0]?.t ?? 0)) / 1000),
        actions: acts.length,
        refusals: events.filter((e) => e.kind === 'refuse').length,
        distinctVerbs: new Set(acts.map((e) => e.verb)).size,
        firstCorrectPrefixAfter: firstPrefix < 0 ? null : firstPrefix,
        solved: events.some((e) => e.kind === 'solve'),
      };
    });
  }
}
