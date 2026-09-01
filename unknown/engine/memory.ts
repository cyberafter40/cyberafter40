/**
 * What the world remembers about the player.
 *
 * This is the only place in the game where one environment can reach another.
 * It is deliberately small: four kinds of memory, no more, because every kind
 * of memory is a rule the player has to discover on their own and an unbounded
 * list of them would be noise rather than a system.
 *
 *   held     — the thing in your hand comes with you
 *   marks    — a surface you scratched stays scratched, wherever it turns up
 *   failures — the environment keeps your discarded sentences
 *   transcript — everything you have ever said, which is what the last
 *                environment asks you to say back
 */

import type { Verb } from './verbs';

export interface WorldMemory {
  /** Archetype of the item in hand, or null. Archetype, not prop id: a pencil
   *  taken from one room is "a pencil" wherever it next appears. */
  held: string | null;
  /** By memoryKey. */
  marks: Record<string, boolean>;
  /** By environment id: utterances that were abandoned there. */
  ghosts: Record<string, Verb[][]>;
  failures: Record<string, number>;
  totalFailures: number;
  cleared: string[];
  /** Every non-zero verb ever emitted, unreduced, with environment boundaries. */
  transcript: { env: string; verbs: Verb[] }[];
  notebook: string;
}

export function emptyMemory(): WorldMemory {
  return {
    held: null,
    marks: {},
    ghosts: {},
    failures: {},
    totalFailures: 0,
    cleared: [],
    transcript: [],
    notebook: '',
  };
}

export function recordFailure(memory: WorldMemory, envId: string, word: readonly Verb[]): void {
  memory.failures[envId] = (memory.failures[envId] ?? 0) + 1;
  memory.totalFailures += 1;
  if (word.length === 0) return;
  const list = (memory.ghosts[envId] ??= []);
  list.push([...word]);
  // Three is as many as a wall can hold and as many as a player can read.
  if (list.length > 3) list.shift();
}

export function recordClear(memory: WorldMemory, envId: string, verbs: readonly Verb[]): void {
  if (!memory.cleared.includes(envId)) memory.cleared.push(envId);
  memory.transcript.push({ env: envId, verbs: [...verbs] });
}

/** Every verb of the last `n` environments, in order. */
export function recentVerbs(memory: WorldMemory, n: number): Verb[] {
  const out: Verb[] = [];
  for (const entry of memory.transcript.slice(-n)) out.push(...entry.verbs);
  return out;
}
