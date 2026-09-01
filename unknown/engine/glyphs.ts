/**
 * The ten glyphs.
 *
 * Glyphs are geometry, not a font. Each is a set of polylines in the unit
 * square, plus an optional filled dot.
 *
 * The load-bearing fact: glyphs 6, 7, 8 and 9 are not authored. They are
 * computed by rotating glyphs 4, 3, 2 and 1 by 180 degrees, because
 * `rot180(n) = 10 - n` IS the inverse law. And 0 and 5 — the only two verbs
 * that are their own opposite — are the only two shapes with 180-degree
 * rotational symmetry.
 *
 * So the visual law and the algebraic law are the same law, implemented once.
 * A player who notices that two glyphs from two different environments are the
 * same shape upside down has not spotted a coincidence; they have derived the
 * grammar. `unknown/__tests__` asserts this relationship holds, which means it
 * cannot silently rot.
 */

import type { Verb } from './verbs';

export type Point = readonly [number, number];
export type Polyline = readonly Point[];

export interface Glyph {
  /** Open polylines, in a unit square with (0,0) bottom-left. */
  readonly strokes: readonly Polyline[];
  /** Filled dots: [x, y, radius]. */
  readonly dots: readonly (readonly [number, number, number])[];
}

const rotPoint = (p: Point): Point => [1 - p[0], 1 - p[1]];

/** Rotate a glyph 180 degrees about the centre of its unit square. */
export function rot180(g: Glyph): Glyph {
  return {
    strokes: g.strokes.map((s) => s.map(rotPoint)),
    dots: g.dots.map(([x, y, r]) => [1 - x, 1 - y, r] as const),
  };
}

/* --- the four authored generators, plus the two symmetric verbs ---------- */

/** 0 WAIT — a single dot. Silence, and rotationally symmetric. */
const G0: Glyph = { strokes: [], dots: [[0.5, 0.5, 0.07]] };

/** 1 OPEN — a tall bar with an arm reaching up and to the right. */
const G1: Glyph = {
  strokes: [
    [
      [0.3, 0.06],
      [0.3, 0.94],
      [0.82, 0.94],
    ],
  ],
  dots: [],
};

/** 2 TAKE — a triangle with its apex up. Lift. */
const G2: Glyph = {
  strokes: [
    [
      [0.5, 0.93],
      [0.11, 0.17],
      [0.89, 0.17],
      [0.5, 0.93],
    ],
  ],
  dots: [],
};

/** 3 MARK — strokes accumulating downward from a full-width top rule. */
const G3: Glyph = {
  strokes: [
    [
      [0.12, 0.87],
      [0.88, 0.87],
    ],
    [
      [0.12, 0.5],
      [0.63, 0.5],
    ],
    [
      [0.12, 0.13],
      [0.38, 0.13],
    ],
  ],
  dots: [],
};

/** 4 APPROACH — an arrow pointing right. Toward. */
const G4: Glyph = {
  strokes: [
    [
      [0.08, 0.5],
      [0.9, 0.5],
    ],
    [
      [0.58, 0.22],
      [0.9, 0.5],
      [0.58, 0.78],
    ],
  ],
  dots: [],
};

/** 5 LOOK — a ring around a dot: verb 0, observed. Symmetric, like 0. */
const G5: Glyph = {
  strokes: [ring(0.5, 0.5, 0.36, 28)],
  dots: [[0.5, 0.5, 0.1]],
};

function ring(cx: number, cy: number, r: number, steps: number): Polyline {
  const pts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    pts.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]);
  }
  return pts;
}

/**
 * The alphabet. 6..9 are derived, never authored — see the file header.
 */
export const GLYPHS: Readonly<Record<Verb, Glyph>> = {
  0: G0,
  1: G1,
  2: G2,
  3: G3,
  4: G4,
  5: G5,
  6: rot180(G4),
  7: rot180(G3),
  8: rot180(G2),
  9: rot180(G1),
};

export function glyphFor(v: Verb): Glyph {
  return GLYPHS[v];
}

/* --- shape identity ------------------------------------------------------ */

const q = (n: number) => (Math.round(n * 1e6) / 1e6).toFixed(6);

function isClosed(line: Polyline): boolean {
  const a = line[0];
  const b = line[line.length - 1];
  return line.length > 2 && !!a && !!b && q(a[0]) === q(b[0]) && q(a[1]) === q(b[1]);
}

/**
 * A polyline's identity as a *shape*, independent of where its point list
 * happens to start or which way round it runs.
 *
 * Verb 5's ring is the reason this exists. Rotating it 180 degrees produces
 * the same circle, but the points come out shifted half a turn, so comparing
 * the arrays element by element would report a difference that no one looking
 * at the screen could ever see. The glyph tests assert a visual law, so they
 * have to compare what is visible.
 */
function canonicalLine(line: Polyline): string {
  const pts = isClosed(line) ? line.slice(0, -1) : line;
  const variants: string[] = [];
  const emit = (seq: readonly Point[]) => variants.push(seq.map((p) => `${q(p[0])},${q(p[1])}`).join(';'));

  const forms: Point[][] = [pts.map((p) => [...p] as unknown as Point), [...pts].reverse()];
  for (const form of forms) {
    if (isClosed(line)) {
      for (let i = 0; i < form.length; i++) emit([...form.slice(i), ...form.slice(0, i)]);
    } else {
      emit(form);
    }
  }
  variants.sort();
  return variants[0] ?? '';
}

/** Canonical form of a whole glyph: stroke order and dot order do not matter. */
export function canonicalGlyph(g: Glyph): string {
  const strokes = g.strokes.map(canonicalLine).sort();
  const dots = g.dots.map(([x, y, r]) => `${q(x)},${q(y)},${q(r)}`).sort();
  return `${strokes.join('|')}#${dots.join('|')}`;
}

/** Do these two glyphs draw the same picture? */
export function sameShape(a: Glyph, b: Glyph): boolean {
  return canonicalGlyph(a) === canonicalGlyph(b);
}
