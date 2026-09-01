/**
 * Drawing the alphabet.
 *
 * The engine owns the geometry; this owns the ink. Nothing here knows what a
 * glyph means, and nothing here has a lookup table from glyph to digit — the
 * only place those two alphabets are ever put side by side is in the player's
 * own head.
 */

import { glyphFor } from '../engine/glyphs';
import type { Verb } from '../engine/verbs';

export interface GlyphStyle {
  color: string;
  width: number;
  /** Turn the glyph upside down — which is to say, turn it into its opposite. */
  rotated?: boolean;
  alpha?: number;
}

export function drawGlyph(
  ctx: CanvasRenderingContext2D,
  v: Verb,
  cx: number,
  cy: number,
  size: number,
  style: GlyphStyle,
): void {
  const g = glyphFor(v);
  ctx.save();
  ctx.globalAlpha = style.alpha ?? 1;
  ctx.strokeStyle = style.color;
  ctx.fillStyle = style.color;
  ctx.lineWidth = style.width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.translate(cx, cy);
  if (style.rotated) ctx.rotate(Math.PI);

  // Unit square, y up, centred.
  const px = (p: readonly [number, number]) =>
    [(p[0] - 0.5) * size, -(p[1] - 0.5) * size] as const;

  for (const stroke of g.strokes) {
    ctx.beginPath();
    stroke.forEach((p, i) => {
      const [x, y] = px(p);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }
  for (const [dx, dy, r] of g.dots) {
    const [x, y] = px([dx, dy]);
    ctx.beginPath();
    ctx.arc(x, y, r * size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** A word, laid out left to right. Rotating a word rotates the whole line. */
export function drawWord(
  ctx: CanvasRenderingContext2D,
  word: readonly Verb[],
  cx: number,
  cy: number,
  size: number,
  style: GlyphStyle,
): void {
  if (word.length === 0) return;
  const gap = size * 1.5;
  const total = (word.length - 1) * gap;
  word.forEach((v, i) => {
    // A rotated word reads backwards as well as upside down, which is exactly
    // what makes a reflection show the undoing of a sentence rather than the
    // sentence. Nothing here has to know that; the geometry does it.
    const slot = style.rotated ? total / 2 - i * gap : -total / 2 + i * gap;
    drawGlyph(ctx, v, cx + slot, cy, size, style);
  });
}
