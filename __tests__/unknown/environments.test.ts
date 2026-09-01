/**
 * Every environment in the game, proved playable.
 *
 * The design promises the player that they may be lost, wrong, or stuck, but
 * never cheated: every way out is reachable by reasoning from what they have
 * been shown. A promise like that cannot be kept by hand. It is kept here, by
 * running an exhaustive solver over all twenty-one environments on every push
 * — including a full front-to-back playthrough, because several of them are
 * only solvable given what the player is carrying when they arrive.
 */

import { ENVIRONMENTS } from '../../unknown/content';
import { validateEnvironment } from '../../unknown/engine/schema';
import { act, commit, start, wait, type EnvState } from '../../unknown/engine/engine';
import { describe as describePath, solve, type Move } from '../../unknown/engine/solve';
import { prepare } from '../../unknown/engine/world';
import {
  emptyMemory,
  recordClear,
  type WorldMemory,
} from '../../unknown/engine/memory';
import { formatWord, parseWord, reduce } from '../../unknown/engine/word';
import type { EnvironmentSpec } from '../../unknown/engine/schema';

const play = (env: EnvironmentSpec, state: EnvState, path: Move[]): EnvState => {
  let s = state;
  for (const m of path) {
    const r = m.propId === null || m.channel === null ? wait(env, s) : act(env, s, m.propId, m.channel);
    s = r.state;
  }
  return s;
};

describe('content is structurally sound', () => {
  it('has twenty-one environments with unique, ordered ids', () => {
    const ids = ENVIRONMENTS.map((e) => e.id);
    expect(ids.length).toBe(21);
    expect(new Set(ids).size).toBe(21);
    expect([...ids].sort()).toEqual(ids);
  });

  it.each(ENVIRONMENTS.map((e) => [e.id, e] as const))('%s validates', (_id, env) => {
    expect(validateEnvironment(env)).toEqual([]);
  });

  /**
   * The plaque is what the player reads; the target is what the way out is
   * listening for. They are the same in every environment except the four
   * where being wrong about that IS the puzzle.
   */
  it('only separates plaque from target where the design says so', () => {
    const divergent = ENVIRONMENTS.filter(
      (e) => e.plaque !== null && e.target !== '@transcript' && e.plaque !== e.target,
    ).map((e) => e.id);
    expect(divergent).toEqual(['012', '017', '018', '019']);
  });
});

/**
 * What a player is expected to be carrying when they arrive.
 *
 * Only three environments care, and each is a deliberate cross-environment
 * dependency rather than an accident. Writing them out here means an
 * environment that quietly starts depending on the past has to say so, and
 * the playthrough test below proves each of these is really earned.
 */
const ARRIVES_WITH: Record<string, (m: WorldMemory) => void> = {
  '016': (m) => {
    m.held = 'branch'; // the clearing has nothing to pick up
  },
  '018': (m) => {
    m.marks['table-003'] = true; // the mark this room is asking you to take back
  },
  '021': (m) => {
    m.transcript = [{ env: '020', verbs: [5] }];
  },
};

describe('every environment is solvable on its own terms', () => {
  it.each(ENVIRONMENTS.map((e) => [e.id, e] as const))(
    '%s has a solution inside its beat budget',
    (_id, env) => {
      const memory = emptyMemory();
      ARRIVES_WITH[env.id]?.(memory);
      const prepared = prepare(env, memory);
      const report = solve(prepared, start(prepared, memory), { maxNodes: 400_000 });
      expect(report.solvable).toBe(true);
      expect(report.shortest!.length).toBeLessThanOrEqual(prepared.beatLimit);
    },
  );
});

/**
 * The real test. One player, from the first room to the last, carrying
 * everything forward: the pencil, the scratch on the stone, the transcript.
 *
 * This is what proves the cross-environment design actually holds together —
 * that the clearing can be solved with what the forest hands you, that the
 * second visit to the room finds the mark you left on the first, and that the
 * finale can always say back whatever this particular run turned out to be.
 */
describe('a full playthrough', () => {
  const memory: WorldMemory = emptyMemory();
  const log: string[] = [];

  it('clears all twenty-one environments in order', () => {
    for (const env of ENVIRONMENTS) {
      const prepared = prepare(env, memory);
      const from = start(prepared, memory);
      const report = solve(prepared, from, { maxNodes: 400_000 });

      expect(
        report.solvable
          ? true
          : `${env.id} (${env.title}) is unreachable when played in sequence`,
      ).toBe(true);

      const final = play(prepared, from, report.shortest!);
      expect(final.solved).toBe(true);
      expect(final.failed).toBeNull();

      log.push(
        `${env.id} ${env.title.padEnd(11)} plaque ${String(env.plaque ?? '—').padEnd(5)} ` +
          `word ${formatWord(final.word).padEnd(5)} ${describePath(prepared, report.shortest)}`,
      );

      commit(prepared, final, memory, 'cleared');
      recordClear(memory, env.id, final.spoken);
    }
    expect(memory.cleared.length).toBe(21);
  });

  it('carried the forest’s tool into the clearing that needs one', () => {
    // 016 has nothing to pick up. It is solvable only with something in hand.
    const clearing = ENVIRONMENTS.find((e) => e.id === '016')!;
    const bare = emptyMemory();
    const withoutTool = prepare(clearing, bare);
    expect(solve(withoutTool, start(withoutTool, bare), { maxNodes: 200_000 }).solvable).toBe(false);

    const carrying = emptyMemory();
    carrying.held = 'branch';
    const withTool = prepare(clearing, carrying);
    expect(solve(withTool, start(withTool, carrying), { maxNodes: 200_000 }).solvable).toBe(true);
  });

  it('found the table still marked on the second visit to the room', () => {
    expect(memory.marks['table-003']).toBeDefined();
  });

  afterAll(() => {
    // Printed on every run: the shortest honest path through the whole game.
    // It is the fastest way to see what a change to one environment did to the
    // rest of them.
    process.stdout.write(`\n${log.join('\n')}\n\n`);
  });
});

describe('the finale speaks the player back to themselves', () => {
  it('asks for a tail of what this player actually said', () => {
    const finale = ENVIRONMENTS[20]!;
    const memory = emptyMemory();
    memory.transcript = [
      { env: '019', verbs: parseWord('4136') as never },
      { env: '020', verbs: parseWord('5') as never },
    ];
    const prepared = prepare(finale, memory);
    expect(prepared.target).not.toBe('@transcript');
    expect(formatWord(reduce(parseWord(prepared.target)))).toBe(prepared.target);
  });

  it('is winnable even for a player who arrives having said almost nothing', () => {
    const finale = ENVIRONMENTS[20]!;
    const memory = emptyMemory();
    const prepared = prepare(finale, memory);
    const report = solve(prepared, start(prepared, memory), { maxNodes: 200_000 });
    expect(report.solvable).toBe(true);
    // With no history to speak of, the room asks for the first thing the game
    // ever asked for: open the door.
    expect(prepared.target).toBe('1');
  });
});
