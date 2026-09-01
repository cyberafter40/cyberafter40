/**
 * Words: sequences of verbs, and the one law that governs them.
 *
 * A word is reduced by deleting every 0 and then repeatedly deleting adjacent
 * pairs that sum to 10. This is free-group reduction — the free product of
 * four free generators {1,2,3,4} with one involution {5} — which means the
 * reduced form is unique no matter what order the deletions happen in.
 *
 * That confluence is not a curiosity. It is why the engine can decide "solved"
 * by comparing two arrays, why the puzzle validator can enumerate solutions,
 * and above all why a player who works the rules out on paper can trust their
 * own arithmetic. A non-confluent rule would make the game feel like it was
 * cheating even when it was not.
 */

import { type Verb, opposes } from './verbs';

/** Parse a plaque string like "238" or "0?0". Unknown digits are dropped. */
export function parseWord(text: string): Verb[] {
  const out: Verb[] = [];
  for (const ch of text) {
    if (ch >= '0' && ch <= '9') out.push(Number(ch) as Verb);
  }
  return out;
}

export function formatWord(word: readonly Verb[]): string {
  return word.join('');
}

/**
 * The reduced form of a word.
 *
 * Implemented as a single left-to-right pass over a stack, which is also
 * exactly how the player's utterance is maintained while they play: every
 * verb they emit is either cancelled against the tail or pushed onto it. So
 * the state the player sees scratched into the ground is always already
 * reduced, and `reduce(everything they did) === what is on the ground`.
 */
export function reduce(word: readonly Verb[]): Verb[] {
  const stack: Verb[] = [];
  for (const v of word) {
    if (v === 0) continue; // silence
    const top = stack[stack.length - 1];
    if (top !== undefined && opposes(top, v)) stack.pop();
    else stack.push(v);
  }
  return stack;
}

/** Append one verb to an already-reduced word, keeping it reduced. */
export function speak(reduced: readonly Verb[], v: Verb): Verb[] {
  if (v === 0) return [...reduced];
  const top = reduced[reduced.length - 1];
  if (top !== undefined && opposes(top, v)) return reduced.slice(0, -1);
  return [...reduced, v];
}

/** The word that undoes `word`: reversed, with every verb inverted. */
export function invert(word: readonly Verb[]): Verb[] {
  const out: Verb[] = [];
  for (let i = word.length - 1; i >= 0; i--) {
    const v = word[i];
    if (v === undefined || v === 0) continue;
    out.push((10 - v) as Verb);
  }
  return out;
}

export function sameWord(a: readonly Verb[], b: readonly Verb[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/** How many verbs of `target` the front of `word` already matches. */
export function commonPrefix(word: readonly Verb[], target: readonly Verb[]): number {
  let n = 0;
  while (n < word.length && n < target.length && word[n] === target[n]) n++;
  return n;
}
