/**
 * Turning a written environment into the one this particular player walks into.
 *
 * Two things are resolved here, and they are the only two things in the game
 * whose value depends on who is playing:
 *
 *   1. the item in their hand, which follows them between environments
 *   2. the final environment's target, which is a tail of their own transcript
 *
 * Both are resolved before the engine starts, so `PuzzleEngine` itself never
 * has to know that some environments are personal.
 */

import { parseWord, reduce, formatWord } from './word';
import { start, transcriptTarget } from './engine';
import { solve } from './solve';
import type { EnvironmentSpec, PropSpec } from './schema';
import type { WorldMemory } from './memory';

/** Archetypes that can leave a mark on the world, and so unlock `surface`. */
const TOOLS = new Set(['pencil', 'branch', 'stone', 'cable', 'shard']);

/**
 * Materialise a carried item, if this environment has a place for it.
 *
 * An environment that does not list an archetype in `accepts` is not being
 * rude: the item waits outside and is handed back on the way out. Props never
 * appear in scenes that were not drawn for them.
 */
function withCarriedItem(env: EnvironmentSpec, memory: WorldMemory): EnvironmentSpec {
  const held = memory.held;
  if (!held || !env.accepts || !env.accepts.includes(held)) return env;
  if (env.startsHolding) return env; // the environment already fills your hands

  const carried: PropSpec = {
    id: 'carried',
    archetype: held as PropSpec['archetype'],
    at: env.acceptAt ?? [0.08, 0.8],
    channels: ['carry', 'gaze'],
    tool: TOOLS.has(held),
    state: { held: true },
  };
  return { ...env, props: [...env.props, carried], startsHolding: 'carried' };
}

/**
 * Resolve `@transcript` into the longest tail of the player's own recent
 * speech that this room can actually say back.
 *
 * The shrink is not a fudge. It is the promise that the last environment is
 * always winnable no matter how the player got there — which matters more
 * than the four-verb ideal, because a finale that can lock someone out for
 * having explored too much would betray the entire design.
 */
function withResolvedTarget(env: EnvironmentSpec, memory: WorldMemory): EnvironmentSpec {
  if (env.target !== '@transcript') return env;

  const ideal = transcriptTarget(memory);
  for (let len = ideal.length; len >= 1; len--) {
    const candidate = ideal.slice(-len);
    const trial: EnvironmentSpec = {
      ...env,
      target: formatWord(candidate),
      // The way out is inscribed with what it is listening for. It always was;
      // this is just the first time the player can read the handwriting.
      plaque: formatWord(candidate),
    };
    if (solve(trial, start(trial, memory), { maxNodes: 120_000 }).solvable) return trial;
  }
  return { ...env, target: '1', plaque: '1' };
}

export function prepare(env: EnvironmentSpec, memory: WorldMemory): EnvironmentSpec {
  return withResolvedTarget(withCarriedItem(env, memory), memory);
}

/** The word the way out is waiting for. Used by tests, never shown. */
export function targetOf(env: EnvironmentSpec, memory: WorldMemory): number[] {
  const prepared = prepare(env, memory);
  return reduce(parseWord(prepared.target));
}
