/**
 * Drawing an environment.
 *
 * The renderer is handed a scene and a state and draws them. It is never told
 * the target word, never asked whether an action was correct, and has no code
 * path that behaves differently for one environment than another. The one
 * thing it knows about solving is a boolean the engine already decided.
 *
 * That separation is not tidiness. It is the reason a reader of this file
 * cannot spoil the game for themselves, and the reason a new environment is a
 * JSON file rather than a change here.
 */

import { PALETTE, WEIGHT } from './palette';
import { drawGlyph, drawWord } from './glyphdraw';
import { drawInscription, PAINTERS, type Box } from './props';
import { layoutProp, metricsFor, type PropLayout, type SceneMetrics } from './layout';
import { isPresent, type EnvState } from '../engine/engine';
import { parseWord } from '../engine/word';
import type { EnvironmentSpec } from '../engine/schema';

export interface RenderInput {
  spec: EnvironmentSpec;
  state: EnvState;
  hovered: { propId: string; channel: string } | null;
  /** Prop id → pixels of recoil left from a refusal. */
  recoil: Record<string, number>;
  /** 0..1, how far a newly emitted glyph has faded. */
  traceFade: number;
  canLeave: boolean;
  /** Seconds since the environment opened, for the slow drift of everything. */
  time: number;
}

export interface Frame {
  layouts: PropLayout[];
  metrics: SceneMetrics;
  exitBox: Box | null;
}

export function render(ctx: CanvasRenderingContext2D, w: number, h: number, input: RenderInput): Frame {
  const { spec, state } = input;
  const visible = spec.props.filter((p) => isPresent(spec, p, state));
  const m = metricsFor(w, h, visible.length);

  ground(ctx, w, h, spec, state, input.time);

  const layouts: PropLayout[] = [];
  for (const p of visible) {
    const s = state.props[p.id];
    if (!s) continue;
    // A thing in your hand is in your hand, not where you found it — held
    // props leave the scene entirely and sit small in the near corner, so a
    // shore does not end up with a piece of driftwood floating over the water.
    const placed = s.held
      ? { ...p, at: [0.07, 0.9] as readonly [number, number], scale: (p.scale ?? 1) * 0.6 }
      : p;
    layouts.push(layoutProp(placed, m));
  }

  let exitBox: Box | null = null;

  for (const l of layouts) {
    const s = state.props[l.spec.id]!;
    const hovered = input.hovered?.propId === l.spec.id;
    const recoil = input.recoil[l.spec.id] ?? 0;

    ctx.save();
    ctx.translate(recoil * (Math.random() - 0.5) * 2, 0);
    ctx.strokeStyle = s.broken ? PALETTE.dim : hovered ? '#ffffff' : PALETTE.line;
    ctx.lineWidth = hovered ? WEIGHT.normal : WEIGHT.thin;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (s.near) nearRing(ctx, l.box);

    const painter = PAINTERS[l.spec.archetype];
    if (painter) painter({ ctx, box: l.box, state: s, spec: l.spec, hover: hovered ? 1 : 0, recoil });

    if (l.spec.glyph !== undefined) drawInscription(ctx, l.box, l.spec.glyph, 0.55);
    if (l.spec.label) inscribe(ctx, l.spec.label, l.box.x + l.box.w / 2, l.box.y + l.box.h * 0.62, Math.max(11, l.box.h * 0.16));
    if (l.spec.reflects) reflection(ctx, l.box, spec);

    ctx.restore();

    if (hovered && input.hovered) outline(ctx, l, input.hovered.channel);
    if (l.spec.role === 'exit') exitBox = l.box;
    if (spec.ghostSurface === l.spec.id) ghosts(ctx, l.box, state);
  }

  if (input.canLeave && exitBox) listening(ctx, exitBox, input.time);
  if (spec.plaque !== null && exitBox) plaque(ctx, spec.plaque, exitBox, spec.plaqueAs ?? 'digits');
  if (spec.trace) trace(ctx, w, h, state, input.traceFade);

  pressure(ctx, w, h, state);

  return { layouts, metrics: m, exitBox };
}

/* --- the world ----------------------------------------------------------- */

function ground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  spec: EnvironmentSpec,
  state: EnvState,
  time: number,
): void {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, PALETTE.air);
  sky.addColorStop(1, PALETTE.ground);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // No horizon line. An earlier version drew one and every prop in the game
  // looked like it was hovering above the floor — these are flat tableaux, not
  // perspective, and the moment a ground line exists the eye starts demanding
  // that things stand on it. What is left is a gradient, and one line that
  // genuinely means something.
  const horizon = spec.family === 'ROOM' || spec.family === 'FACILITY' ? h * 0.74 : h * 0.68;
  ctx.save();
  ctx.strokeStyle = PALETTE.faint;
  ctx.lineWidth = WEIGHT.hair;

  // The world moves when the player waits, and only then.
  if (spec.cycle) {
    const phase = Math.floor(state.worldTime / spec.cycle) % 2;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    const lift = phase === 0 ? h * 0.06 : 0;
    ctx.moveTo(0, horizon + h * 0.08 - lift + Math.sin(time) * 2);
    ctx.lineTo(w, horizon + h * 0.08 - lift - Math.sin(time) * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function nearRing(ctx: CanvasRenderingContext2D, box: Box): void {
  ctx.save();
  ctx.strokeStyle = PALETTE.dim;
  ctx.lineWidth = WEIGHT.hair;
  ctx.beginPath();
  ctx.ellipse(box.x + box.w / 2, box.y + box.h + 6, box.w * 0.75, box.h * 0.12, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function outline(ctx: CanvasRenderingContext2D, l: PropLayout, channel: string): void {
  const region = l.regions.find((r) => r.channel === channel);
  if (!region) return;
  ctx.save();
  ctx.strokeStyle = PALETTE.dim;
  ctx.lineWidth = WEIGHT.hair;
  ctx.setLineDash([3, 5]);
  ctx.strokeRect(region.box.x, region.box.y, region.box.w, region.box.h);
  ctx.restore();
}

/* --- inscriptions -------------------------------------------------------- */

function inscribe(ctx: CanvasRenderingContext2D, text: string, cx: number, cy: number, size: number): void {
  ctx.save();
  ctx.fillStyle = PALETTE.scratch;
  ctx.font = `${size}px ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy);
  ctx.restore();
}

/**
 * The number over the way out.
 *
 * Rendered as digits, in the typeface numbers over doors are always rendered
 * in, because for most of this game the player needs to be able to read it as
 * a label and get on with their life.
 */
function plaque(
  ctx: CanvasRenderingContext2D,
  text: string,
  exitBox: Box,
  as: 'digits' | 'glyphs',
): void {
  const size = Math.max(14, exitBox.h * 0.17);
  // Kept on screen even when the way out is at the very edge of the world.
  const margin = size * text.length * 0.4 + 12;
  const cx = Math.min(
    Math.max(exitBox.x + exitBox.w / 2, margin),
    ctx.canvas.width / (window.devicePixelRatio || 1) - margin,
  );
  const cy = Math.max(size * 1.4, exitBox.y - size * 1.6);
  ctx.save();
  ctx.globalAlpha = 0.8;
  if (as === 'glyphs') {
    drawWord(ctx, parseWord(text), cx, cy, size * 1.1, {
      color: PALETTE.scratch,
      width: WEIGHT.thin,
    });
  } else {
    inscribe(ctx, text, cx, cy, size);
  }
  ctx.restore();
}

/**
 * A reflecting surface.
 *
 * It shows the number over the way out the only way a reflection can: upside
 * down, and therefore backwards, and therefore — though nothing here knows it
 * — as the undoing of what it says.
 */
function reflection(ctx: CanvasRenderingContext2D, box: Box, spec: EnvironmentSpec): void {
  const word = parseWord(spec.plaque ?? '');
  if (word.length === 0) return;
  const size = Math.min(box.w / (word.length * 1.7), box.h * 0.42);
  drawWord(ctx, word, box.x + box.w / 2, box.y + box.h * 0.55, size, {
    color: PALETTE.scratch,
    width: WEIGHT.hair,
    rotated: true,
    alpha: 0.7,
  });
}

/** Sentences abandoned here, still scratched where they were left. */
function ghosts(ctx: CanvasRenderingContext2D, box: Box, state: EnvState): void {
  state.ghosts.forEach((g, i) => {
    if (g.length === 0) return;
    const size = Math.min(box.w / (g.length * 2.2), box.h * 0.16);
    drawWord(ctx, g, box.x + box.w / 2, box.y - box.h * (0.12 + i * 0.2), size, {
      color: PALETTE.scratch,
      width: WEIGHT.hair,
      alpha: 0.18,
    });
  });
}

/* --- the utterance ------------------------------------------------------- */

/**
 * What the player has said, scratched along the ground at their feet.
 *
 * Part of the world rather than a panel, low contrast, and — the point of the
 * whole thing — visibly shorter the moment two opposites meet.
 */
function trace(ctx: CanvasRenderingContext2D, w: number, h: number, state: EnvState, fade: number): void {
  const y = h - Math.max(26, h * 0.045);
  const size = Math.min(20, w * 0.026);
  if (state.word.length > 0) {
    drawWord(ctx, state.word, w / 2, y, size, {
      color: PALETTE.scratch,
      width: WEIGHT.hair,
      alpha: 0.42,
    });
  }
  // The verb just spoken, brighter for a moment, including the silent one.
  if (state.lastVerb !== null && fade > 0) {
    drawGlyph(ctx, state.lastVerb, w / 2, y - size * 2.1, size * 0.8, {
      color: PALETTE.line,
      width: WEIGHT.hair,
      alpha: fade * 0.5,
    });
  }
}

function listening(ctx: CanvasRenderingContext2D, box: Box, time: number): void {
  ctx.save();
  ctx.globalAlpha = 0.2 + Math.sin(time * 2) * 0.06;
  ctx.fillStyle = PALETTE.listening;
  ctx.fillRect(box.x, box.y, box.w, box.h);
  ctx.globalAlpha = 0.75;
  ctx.strokeStyle = PALETTE.listening;
  ctx.lineWidth = WEIGHT.thin;
  ctx.strokeRect(box.x, box.y, box.w, box.h);
  ctx.restore();
}

/** The environment running out of patience, told as light rather than a number. */
function pressure(ctx: CanvasRenderingContext2D, w: number, h: number, state: EnvState): void {
  const spent = Math.min(1, state.beats / state.beatLimit);
  if (spent < 0.55) return;
  const t = (spent - 0.55) / 0.45;
  const vignette = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.2, w / 2, h / 2, Math.max(w, h) * 0.75);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, `rgba(0,0,0,${0.75 * t})`);
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);
}
