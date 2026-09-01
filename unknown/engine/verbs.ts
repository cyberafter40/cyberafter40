/**
 * The ten verbs.
 *
 * This file is the whole language. Everything else in the engine is
 * bookkeeping around it.
 *
 * Nothing here is ever shown to the player as text. The names exist so that
 * the people building environments can talk to each other; the player only
 * ever sees a glyph (see `glyphs.ts`) or a digit on a plaque, and is never
 * told the two are the same alphabet.
 */

export type Verb = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export const VERBS: readonly Verb[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/**
 * `inverse(n) = 10 - n`, with 0 mapped to itself.
 *
 * Two consequences the player has to discover on their own:
 * 0 is the identity (silence), and 5 is the only verb that undoes itself.
 */
export function inverse(v: Verb): Verb {
  return (v === 0 ? 0 : 10 - v) as Verb;
}

/** True when the two verbs annihilate on contact. */
export function opposes(a: Verb, b: Verb): boolean {
  return a !== 0 && b !== 0 && a + b === 10;
}

/**
 * The six channels every interactable region belongs to.
 *
 * Five are toggles between opposites, one is self-inverse, one is ambient.
 * Six channels is the entire input system of the game — there is no verb the
 * player can perform that is not one of these, and no channel that does not
 * map onto the inverse law above.
 */
export type Channel = 'aperture' | 'carry' | 'proximity' | 'surface' | 'gaze';

/** The verb a channel emits, given the direction the toggle is moving. */
export const CHANNEL_VERBS: Record<Channel, { forward: Verb; back: Verb }> = {
  aperture: { forward: 1, back: 9 }, // open  / close
  carry: { forward: 2, back: 8 }, //    take  / place
  surface: { forward: 3, back: 7 }, //  mark  / erase
  proximity: { forward: 4, back: 6 }, //approach / withdraw
  gaze: { forward: 5, back: 5 }, //     look  / look
};

/** WAIT. Emitted by clicking nothing; costs a beat, says nothing. */
export const WAIT: Verb = 0;

/**
 * Which world flag a channel toggles. The renderer reads these to decide what
 * a prop looks like; it never reads the verb.
 */
export const CHANNEL_FLAG: Record<Channel, 'open' | 'held' | 'near' | 'marked' | 'seen'> = {
  aperture: 'open',
  carry: 'held',
  proximity: 'near',
  surface: 'marked',
  gaze: 'seen',
};
