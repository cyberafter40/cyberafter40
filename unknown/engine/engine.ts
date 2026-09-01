/**
 * The puzzle engine.
 *
 * This is the only module that knows what "solved" means. The renderer is
 * handed a state snapshot and a boolean and draws them; it is never told the
 * target word except as opaque glyph geometry for the plaque, which is the
 * same thing the player is looking at.
 *
 * Everything here is pure: `act` takes a state and returns a new one. That is
 * what makes the solver in `solve.ts` possible, and the solver is what proves
 * every environment in the game is fair.
 */

import { CHANNEL_FLAG, CHANNEL_VERBS, type Channel, type Verb, WAIT } from './verbs';
import { parseWord, reduce, sameWord, speak } from './word';
import {
  DEFAULT_PROP_STATE,
  type EnvironmentSpec,
  type PropSpec,
  type PropState,
} from './schema';
import { recentVerbs, type WorldMemory } from './memory';

export type Refusal =
  | 'hands-full' // you are already carrying something
  | 'empty-handed' // that channel needs something in your hand
  | 'no-tool' // what you are holding cannot mark or break
  | 'occupied' // you are standing at something else
  | 'absent' // it is not here at this hour
  | 'broken' // it does not do that any more
  | 'sealed'; // the way out is not listening yet

export type FailReason = 'time' | 'unspeakable';

export interface EnvState {
  readonly envId: string;
  props: Record<string, PropState>;
  /** The utterance, already reduced. */
  word: Verb[];
  /** Every verb emitted here, unreduced — what goes into the transcript. */
  spoken: Verb[];
  /** Non-zero verbs emitted. The way out will not open before you speak once. */
  voiced: number;
  beats: number;
  beatLimit: number;
  worldTime: number;
  held: string | null;
  target: Verb[];
  solved: boolean;
  failed: FailReason | null;
  /** Last verb emitted, for the trace strip's fade-in. */
  lastVerb: Verb | null;
  lastRefusal: Refusal | null;
  ghosts: Verb[][];
}

export interface ActResult {
  state: EnvState;
  emitted: Verb | null;
  refusal: Refusal | null;
  /** True only on the transition into solved, so the renderer can chime once. */
  justSolved: boolean;
  justFailed: FailReason | null;
}

/* ------------------------------------------------------------------------ */

function propState(spec: PropSpec, memory: WorldMemory): PropState {
  const base: PropState = { ...DEFAULT_PROP_STATE, ...spec.state };
  if (spec.memoryKey && memory.marks[spec.memoryKey] !== undefined) {
    base.marked = memory.marks[spec.memoryKey] === true;
  }
  return base;
}

/**
 * The finale's target: the tail of what this player has actually been saying.
 *
 * Bounded on purpose. A long, messy run reduces to a long, messy word, and
 * asking someone to reproduce thirty verbs exactly would punish the curiosity
 * the whole game is built to reward. Four verbs is enough to be unmistakably
 * personal and short enough to always be speakable.
 */
export function transcriptTarget(memory: WorldMemory): Verb[] {
  const tail = reduce(recentVerbs(memory, 5)).slice(-4);
  // Opening a door is the fallback, which is also where the game started.
  return tail.length > 0 ? tail : [1];
}

export function start(env: EnvironmentSpec, memory: WorldMemory): EnvState {
  const props: Record<string, PropState> = {};
  for (const spec of env.props) props[spec.id] = propState(spec, memory);

  let held: string | null = null;
  if (env.startsHolding) {
    held = env.startsHolding;
    const s = props[env.startsHolding];
    if (s) s.held = true;
  }

  const target =
    env.target === '@transcript' ? transcriptTarget(memory) : reduce(parseWord(env.target));

  return {
    envId: env.id,
    props,
    word: [],
    spoken: [],
    voiced: 0,
    beats: 0,
    beatLimit: env.beatLimit,
    worldTime: 0,
    held,
    target,
    solved: false,
    failed: null,
    lastVerb: null,
    lastRefusal: null,
    ghosts: (memory.ghosts[env.id] ?? []).map((g) => [...g]),
  };
}

/** Which half of the world clock we are in. Environments without a cycle sit at 0. */
export function phaseOf(env: EnvironmentSpec, state: EnvState): number {
  if (!env.cycle) return 0;
  return Math.floor(state.worldTime / env.cycle) % 2;
}

export function isPresent(env: EnvironmentSpec, spec: PropSpec, state: EnvState): boolean {
  const s = state.props[spec.id];
  if (s?.gone) return false;
  if (!spec.phases) return true;
  return spec.phases.includes(phaseOf(env, state));
}

/**
 * What a channel would emit right now, or why it will not.
 *
 * Kept separate from `act` so the renderer can dim an unavailable region
 * without ever learning what verb it would have produced.
 */
export function probe(
  env: EnvironmentSpec,
  state: EnvState,
  propId: string,
  channel: Channel,
): { verb: Verb } | { refusal: Refusal } {
  const spec = env.props.find((p) => p.id === propId);
  const s = state.props[propId];
  if (!spec || !s) return { refusal: 'absent' };
  if (!isPresent(env, spec, state)) return { refusal: 'absent' };
  if (!spec.channels.includes(channel)) return { refusal: 'absent' };
  if (s.broken && channel !== 'gaze') return { refusal: 'broken' };

  switch (channel) {
    case 'gaze':
      return { verb: 5 };

    case 'aperture':
      return { verb: s.open ? CHANNEL_VERBS.aperture.back : CHANNEL_VERBS.aperture.forward };

    case 'carry':
      if (s.held) return { verb: CHANNEL_VERBS.carry.back }; // put it down
      if (state.held !== null) return { refusal: 'hands-full' };
      return { verb: CHANNEL_VERBS.carry.forward };

    case 'proximity': {
      if (s.near) return { verb: CHANNEL_VERBS.proximity.back };
      // You cannot cross from one thing to another in one step. Stepping back
      // has to be a decision, which is what makes 4 6 something you can watch
      // yourself do rather than something that happens to you.
      const elsewhere = Object.entries(state.props).some(([id, ps]) => id !== propId && ps.near);
      if (elsewhere) return { refusal: 'occupied' };
      return { verb: CHANNEL_VERBS.proximity.forward };
    }

    case 'surface': {
      // One rule, no exceptions: you need something in your hand to leave a
      // mark on the world, and the same to take one off it.
      if (state.held === null) return { refusal: 'empty-handed' };
      const tool = env.props.find((p) => p.id === state.held);
      if (!tool?.tool) return { refusal: 'no-tool' };
      if (spec.destructible) return { verb: CHANNEL_VERBS.surface.back }; // 7, and final
      return { verb: s.marked ? CHANNEL_VERBS.surface.back : CHANNEL_VERBS.surface.forward };
    }
  }
}

function applyEffect(
  env: EnvironmentSpec,
  state: EnvState,
  propId: string,
  channel: Channel,
): void {
  const spec = env.props.find((p) => p.id === propId);
  const s = state.props[propId];
  if (!spec || !s) return;

  const flag = CHANNEL_FLAG[channel];
  switch (flag) {
    case 'open':
      s.open = !s.open;
      break;
    case 'held':
      if (s.held) {
        s.held = false;
        state.held = null;
      } else {
        s.held = true;
        state.held = propId;
      }
      break;
    case 'near':
      s.near = !s.near;
      break;
    case 'marked':
      if (spec.destructible) s.broken = true;
      else s.marked = !s.marked;
      break;
    case 'seen':
      break; // looking leaves no trace on the thing looked at
  }
}

function settle(state: EnvState): void {
  if (state.beats > state.beatLimit && !state.solved) state.failed = 'time';
  state.solved = state.voiced > 0 && sameWord(state.word, state.target) && state.failed === null;
}

/** Perform one interaction. Refusals cost a beat and say nothing. */
export function act(
  env: EnvironmentSpec,
  state: EnvState,
  propId: string,
  channel: Channel,
): ActResult {
  if (state.failed) return { state, emitted: null, refusal: null, justSolved: false, justFailed: null };

  const next: EnvState = {
    ...state,
    props: Object.fromEntries(Object.entries(state.props).map(([k, v]) => [k, { ...v }])),
    word: [...state.word],
    spoken: [...state.spoken],
    ghosts: state.ghosts,
  };

  const outcome = probe(env, state, propId, channel);
  next.beats += 1;
  next.worldTime += 1;

  if ('refusal' in outcome) {
    next.lastRefusal = outcome.refusal;
    next.lastVerb = null;
    const wasSolved = state.solved;
    settle(next);
    return {
      state: next,
      emitted: null,
      refusal: outcome.refusal,
      justSolved: next.solved && !wasSolved,
      justFailed: next.failed && !state.failed ? next.failed : null,
    };
  }

  applyEffect(env, next, propId, channel);
  next.word = speak(next.word, outcome.verb);
  next.spoken.push(outcome.verb);
  next.voiced += 1;
  next.lastVerb = outcome.verb;
  next.lastRefusal = null;

  const wasSolved = state.solved;
  settle(next);
  return {
    state: next,
    emitted: outcome.verb,
    refusal: null,
    justSolved: next.solved && !wasSolved,
    justFailed: next.failed && !state.failed ? next.failed : null,
  };
}

/** Click on nothing. Moves the world, says nothing. */
export function wait(env: EnvironmentSpec, state: EnvState): ActResult {
  if (state.failed) return { state, emitted: null, refusal: null, justSolved: false, justFailed: null };
  const next: EnvState = {
    ...state,
    props: Object.fromEntries(Object.entries(state.props).map(([k, v]) => [k, { ...v }])),
    word: [...state.word],
    spoken: [...state.spoken, WAIT],
    ghosts: state.ghosts,
  };
  next.beats += 1;
  next.worldTime += 1;
  next.lastVerb = WAIT;
  next.lastRefusal = null;
  const wasSolved = state.solved;
  settle(next);
  return {
    state: next,
    emitted: WAIT,
    refusal: null,
    justSolved: next.solved && !wasSolved,
    justFailed: next.failed && !state.failed ? next.failed : null,
  };
}

/** Is the way out listening? */
export function canLeave(state: EnvState): boolean {
  return state.solved && !state.failed;
}

/**
 * Fold this attempt into the world's memory. Called on leaving, whether the
 * environment was solved or abandoned.
 */
export function commit(
  env: EnvironmentSpec,
  state: EnvState,
  memory: WorldMemory,
  outcome: 'cleared' | 'reset',
): void {
  for (const spec of env.props) {
    if (!spec.memoryKey) continue;
    const s = state.props[spec.id];
    if (s) memory.marks[spec.memoryKey] = s.marked;
  }
  if (outcome === 'cleared') {
    // The thing in your hand comes with you.
    const heldSpec = state.held ? env.props.find((p) => p.id === state.held) : undefined;
    memory.held = heldSpec ? heldSpec.archetype : null;
  }
}
