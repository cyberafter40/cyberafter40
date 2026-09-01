/**
 * The whole visual vocabulary. Nine values, no images, no fonts to load.
 *
 * Everything in the game is drawn as pale lines on a near-black ground, at
 * three weights: present, dim, and gone. Restraint is not an aesthetic
 * preference here — it is what makes a single scratched glyph on a door
 * readable as information rather than decoration.
 */
export const PALETTE = {
  ground: '#0a0b0d',
  air: '#101216',
  line: '#d6d2c8',
  dim: '#4c4a45',
  faint: '#26262a',
  /** The one warm colour in the game. Used only when the way out is listening. */
  listening: '#e0b877',
  /** Refusal. Used for a single frame of recoil, never as a fill. */
  refuse: '#7a3f3f',
  scratch: '#8c8377',
};

export const WEIGHT = { hair: 1, thin: 1.4, normal: 2, heavy: 3 };
