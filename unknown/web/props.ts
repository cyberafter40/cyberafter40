/**
 * How things look.
 *
 * Every archetype is a few dozen line segments. The renderer's job is to make
 * a door unmistakably a door and its state unmistakably readable at a glance —
 * open, marked, broken, near — because the state of things is the only
 * feedback the game ever gives. There is no text to fall back on.
 *
 * Nothing in this file imports the engine's verbs or words. A prop knows it is
 * open; it does not know that opening it said anything.
 */

import { PALETTE, WEIGHT } from './palette';
import { drawGlyph } from './glyphdraw';
import type { PropSpec, PropState } from '../engine/schema';
import type { Verb } from '../engine/verbs';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DrawContext {
  ctx: CanvasRenderingContext2D;
  box: Box;
  state: PropState;
  spec: PropSpec;
  /** 0..1 — how strongly this prop is being pointed at. */
  hover: number;
  /** Pixels of recoil from a refusal, decaying. */
  recoil: number;
}

const line = (ctx: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[]) => {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.stroke();
};

const rect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.stroke();
};

type Painter = (d: DrawContext) => void;

/* --- indoor -------------------------------------------------------------- */

const door: Painter = ({ ctx, box: b, state }) => {
  rect(ctx, b.x, b.y, b.w, b.h);
  if (state.open) {
    // The leaf swung inward: a wedge of the dark beyond.
    ctx.save();
    ctx.fillStyle = PALETTE.air;
    ctx.beginPath();
    ctx.moveTo(b.x + 2, b.y + 2);
    ctx.lineTo(b.x + b.w * 0.62, b.y + b.h * 0.1);
    ctx.lineTo(b.x + b.w * 0.62, b.y + b.h * 0.94);
    ctx.lineTo(b.x + 2, b.y + b.h - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else {
    ctx.beginPath();
    ctx.arc(b.x + b.w * 0.8, b.y + b.h * 0.52, Math.max(2.5, b.w * 0.045), 0, Math.PI * 2);
    ctx.stroke();
  }
};

const windowProp: Painter = ({ ctx, box: b, state }) => {
  rect(ctx, b.x, b.y, b.w, b.h);
  if (state.broken) {
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;
    for (const a of [0.4, 1.5, 2.6, 3.9, 5.1]) {
      line(ctx, [
        [cx, cy],
        [cx + Math.cos(a) * b.w * 0.6, cy + Math.sin(a) * b.h * 0.6],
      ]);
    }
  } else if (state.open) {
    line(ctx, [
      [b.x, b.y + b.h * 0.28],
      [b.x + b.w, b.y + b.h * 0.28],
    ]);
    line(ctx, [
      [b.x + b.w * 0.06, b.y + b.h * 0.28],
      [b.x + b.w * 0.06, b.y + b.h * 0.05],
    ]);
  } else {
    line(ctx, [
      [b.x, b.y + b.h * 0.5],
      [b.x + b.w, b.y + b.h * 0.5],
    ]);
    line(ctx, [
      [b.x + b.w * 0.5, b.y],
      [b.x + b.w * 0.5, b.y + b.h],
    ]);
  }
};

const chair: Painter = ({ ctx, box: b, state }) => {
  const lift = state.held ? -b.h * 0.18 : 0;
  const y = b.y + lift;
  line(ctx, [
    [b.x + b.w * 0.18, y + b.h],
    [b.x + b.w * 0.18, y + b.h * 0.05],
  ]);
  line(ctx, [
    [b.x + b.w * 0.18, y + b.h * 0.52],
    [b.x + b.w * 0.9, y + b.h * 0.52],
  ]);
  line(ctx, [
    [b.x + b.w * 0.9, y + b.h * 0.52],
    [b.x + b.w * 0.9, y + b.h],
  ]);
  line(ctx, [
    [b.x + b.w * 0.18, y + b.h * 0.08],
    [b.x + b.w * 0.68, y + b.h * 0.08],
  ]);
};

const table: Painter = ({ ctx, box: b, state }) => {
  line(ctx, [
    [b.x, b.y + b.h * 0.3],
    [b.x + b.w, b.y + b.h * 0.3],
  ]);
  line(ctx, [
    [b.x + b.w * 0.12, b.y + b.h * 0.3],
    [b.x + b.w * 0.12, b.y + b.h],
  ]);
  line(ctx, [
    [b.x + b.w * 0.88, b.y + b.h * 0.3],
    [b.x + b.w * 0.88, b.y + b.h],
  ]);
  if (state.marked) scratch(ctx, b.x + b.w * 0.32, b.y + b.h * 0.18, b.w * 0.36);
};

const pencil: Painter = ({ ctx, box: b, state }) => {
  const y = state.held ? b.y - b.h * 0.25 : b.y;
  line(ctx, [
    [b.x + b.w * 0.1, y + b.h * 0.8],
    [b.x + b.w * 0.82, y + b.h * 0.24],
  ]);
  line(ctx, [
    [b.x + b.w * 0.82, y + b.h * 0.24],
    [b.x + b.w * 0.95, y + b.h * 0.12],
  ]);
};

const lamp: Painter = ({ ctx, box: b, state }) => {
  line(ctx, [
    [b.x + b.w * 0.3, b.y + b.h * 0.3],
    [b.x + b.w * 0.7, b.y + b.h * 0.3],
  ]);
  line(ctx, [
    [b.x + b.w * 0.38, b.y + b.h * 0.3],
    [b.x + b.w * 0.5, b.y],
  ]);
  line(ctx, [
    [b.x + b.w * 0.62, b.y + b.h * 0.3],
    [b.x + b.w * 0.5, b.y],
  ]);
  if (state.broken) {
    line(ctx, [
      [b.x + b.w * 0.32, b.y + b.h * 0.44],
      [b.x + b.w * 0.68, b.y + b.h * 0.16],
    ]);
    return;
  }
  if (state.open) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(b.x + b.w * 0.5, b.y + b.h * 0.42, b.w * 0.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
};

const clock: Painter = ({ ctx, box: b, spec }) => {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const r = Math.min(b.w, b.h) * 0.44;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  // 3:14, in three environments, for eleven hours, until somebody reads it as
  // a word instead of a time.
  const hour = -Math.PI / 2 + (3 / 12) * Math.PI * 2;
  const minute = -Math.PI / 2 + (14 / 60) * Math.PI * 2;
  line(ctx, [
    [cx, cy],
    [cx + Math.cos(hour) * r * 0.5, cy + Math.sin(hour) * r * 0.5],
  ]);
  line(ctx, [
    [cx, cy],
    [cx + Math.cos(minute) * r * 0.8, cy + Math.sin(minute) * r * 0.8],
  ]);
  void spec;
};

const painting: Painter = ({ ctx, box: b, state }) => {
  rect(ctx, b.x, b.y, b.w, b.h);
  rect(ctx, b.x + b.w * 0.12, b.y + b.h * 0.14, b.w * 0.76, b.h * 0.72);
  if (state.marked) scratch(ctx, b.x + b.w * 0.24, b.y + b.h * 0.5, b.w * 0.5);
};

/* --- outdoor ------------------------------------------------------------- */

const tree: Painter = ({ ctx, box: b, state }) => {
  line(ctx, [
    [b.x + b.w * 0.5, b.y + b.h],
    [b.x + b.w * 0.5, b.y + b.h * 0.42],
  ]);
  ctx.beginPath();
  ctx.moveTo(b.x + b.w * 0.5, b.y);
  ctx.lineTo(b.x + b.w * 0.14, b.y + b.h * 0.5);
  ctx.lineTo(b.x + b.w * 0.86, b.y + b.h * 0.5);
  ctx.closePath();
  ctx.stroke();
  if (state.marked) scratch(ctx, b.x + b.w * 0.36, b.y + b.h * 0.66, b.w * 0.28);
};

const stone: Painter = ({ ctx, box: b, state }) => {
  const y = state.held ? b.y - b.h * 0.3 : b.y;
  ctx.beginPath();
  ctx.moveTo(b.x + b.w * 0.08, y + b.h * 0.92);
  ctx.lineTo(b.x + b.w * 0.24, y + b.h * 0.34);
  ctx.lineTo(b.x + b.w * 0.62, y + b.h * 0.18);
  ctx.lineTo(b.x + b.w * 0.94, y + b.h * 0.56);
  ctx.lineTo(b.x + b.w * 0.82, y + b.h * 0.92);
  ctx.closePath();
  ctx.stroke();
  if (state.marked) scratch(ctx, b.x + b.w * 0.32, y + b.h * 0.58, b.w * 0.34);
};

const branch: Painter = ({ ctx, box: b, state }) => {
  const y = state.held ? b.y - b.h * 0.28 : b.y;
  line(ctx, [
    [b.x + b.w * 0.05, y + b.h * 0.72],
    [b.x + b.w * 0.55, y + b.h * 0.46],
    [b.x + b.w * 0.95, y + b.h * 0.56],
  ]);
  line(ctx, [
    [b.x + b.w * 0.55, y + b.h * 0.46],
    [b.x + b.w * 0.7, y + b.h * 0.2],
  ]);
};

const bird: Painter = ({ ctx, box: b }) => {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h * 0.5;
  ctx.beginPath();
  ctx.moveTo(cx - b.w * 0.34, cy);
  ctx.quadraticCurveTo(cx - b.w * 0.16, cy - b.h * 0.22, cx, cy);
  ctx.quadraticCurveTo(cx + b.w * 0.16, cy - b.h * 0.22, cx + b.w * 0.34, cy);
  ctx.stroke();
};

const path: Painter = ({ ctx, box: b }) => {
  line(ctx, [
    [b.x + b.w * 0.32, b.y + b.h],
    [b.x + b.w * 0.44, b.y],
  ]);
  line(ctx, [
    [b.x + b.w * 0.72, b.y + b.h],
    [b.x + b.w * 0.6, b.y],
  ]);
};

const rock: Painter = ({ ctx, box: b, state }) => {
  ctx.beginPath();
  ctx.moveTo(b.x, b.y + b.h);
  ctx.lineTo(b.x + b.w * 0.3, b.y + b.h * 0.2);
  ctx.lineTo(b.x + b.w * 0.72, b.y + b.h * 0.34);
  ctx.lineTo(b.x + b.w, b.y + b.h);
  ctx.stroke();
  if (state.marked) scratch(ctx, b.x + b.w * 0.3, b.y + b.h * 0.62, b.w * 0.36);
};

const boat: Painter = ({ ctx, box: b }) => {
  ctx.beginPath();
  ctx.moveTo(b.x, b.y + b.h * 0.52);
  ctx.quadraticCurveTo(b.x + b.w * 0.5, b.y + b.h, b.x + b.w, b.y + b.h * 0.52);
  ctx.stroke();
  line(ctx, [
    [b.x + b.w * 0.5, b.y + b.h * 0.66],
    [b.x + b.w * 0.5, b.y],
  ]);
};

const shell: Painter = ({ ctx, box: b, state }) => {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h * 0.72;
  const r = Math.min(b.w, b.h) * 0.42;
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI, 0);
  ctx.stroke();
  if (state.open) {
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.5, r, Math.PI, 0);
    ctx.stroke();
  } else {
    line(ctx, [
      [cx - r, cy],
      [cx + r, cy],
    ]);
  }
};

const water: Painter = ({ ctx, box: b }) => {
  for (let i = 0; i < 3; i++) {
    const y = b.y + b.h * (0.3 + i * 0.24);
    ctx.beginPath();
    ctx.moveTo(b.x, y);
    for (let x = 0; x <= b.w; x += b.w / 8) {
      ctx.quadraticCurveTo(b.x + x + b.w / 16, y + (i % 2 ? 4 : -4), b.x + x + b.w / 8, y);
    }
    ctx.stroke();
  }
};

const lighthouse: Painter = ({ ctx, box: b, state }) => {
  line(ctx, [
    [b.x + b.w * 0.3, b.y + b.h],
    [b.x + b.w * 0.4, b.y + b.h * 0.24],
    [b.x + b.w * 0.6, b.y + b.h * 0.24],
    [b.x + b.w * 0.7, b.y + b.h],
  ]);
  rect(ctx, b.x + b.w * 0.36, b.y + b.h * 0.06, b.w * 0.28, b.h * 0.18);
  if (state.open) {
    ctx.save();
    ctx.globalAlpha = 0.45;
    line(ctx, [
      [b.x + b.w * 0.64, b.y + b.h * 0.15],
      [b.x + b.w * 1.5, b.y + b.h * 0.02],
    ]);
    ctx.restore();
  }
};

const mirror: Painter = ({ ctx, box: b }) => {
  rect(ctx, b.x, b.y, b.w, b.h);
  ctx.save();
  ctx.globalAlpha = 0.35;
  rect(ctx, b.x + 5, b.y + 5, b.w - 10, b.h - 10);
  ctx.restore();
};

/* --- facility ------------------------------------------------------------ */

const hatch: Painter = ({ ctx, box: b, state }) => {
  rect(ctx, b.x, b.y, b.w, b.h);
  if (state.open) {
    ctx.save();
    ctx.fillStyle = PALETTE.air;
    ctx.fillRect(b.x + b.w * 0.12, b.y + b.h * 0.12, b.w * 0.76, b.h * 0.76);
    ctx.restore();
    rect(ctx, b.x + b.w * 0.12, b.y + b.h * 0.12, b.w * 0.76, b.h * 0.76);
  } else {
    line(ctx, [
      [b.x + b.w * 0.2, b.y + b.h * 0.5],
      [b.x + b.w * 0.8, b.y + b.h * 0.5],
    ]);
  }
};

const switchProp: Painter = ({ ctx, box: b, state }) => {
  rect(ctx, b.x + b.w * 0.3, b.y + b.h * 0.2, b.w * 0.4, b.h * 0.6);
  const y = state.open ? b.y + b.h * 0.34 : b.y + b.h * 0.66;
  line(ctx, [
    [b.x + b.w * 0.36, y],
    [b.x + b.w * 0.64, y],
  ]);
};

const monitor: Painter = ({ ctx, box: b, state }) => {
  rect(ctx, b.x, b.y, b.w, b.h * 0.74);
  line(ctx, [
    [b.x + b.w * 0.35, b.y + b.h * 0.74],
    [b.x + b.w * 0.65, b.y + b.h * 0.74],
  ]);
  line(ctx, [
    [b.x + b.w * 0.25, b.y + b.h],
    [b.x + b.w * 0.75, b.y + b.h],
  ]);
  if (state.broken) {
    line(ctx, [
      [b.x + b.w * 0.15, b.y + b.h * 0.12],
      [b.x + b.w * 0.6, b.y + b.h * 0.6],
    ]);
    line(ctx, [
      [b.x + b.w * 0.75, b.y + b.h * 0.16],
      [b.x + b.w * 0.4, b.y + b.h * 0.66],
    ]);
  }
};

const cable: Painter = ({ ctx, box: b, state }) => {
  const y = state.held ? b.y - b.h * 0.28 : b.y;
  ctx.beginPath();
  ctx.moveTo(b.x, y + b.h * 0.4);
  ctx.quadraticCurveTo(b.x + b.w * 0.5, y + b.h, b.x + b.w, y + b.h * 0.4);
  ctx.stroke();
};

/* --- surreal ------------------------------------------------------------- */

const gravestone: Painter = ({ ctx, box: b, state }) => {
  ctx.beginPath();
  ctx.moveTo(b.x + b.w * 0.15, b.y + b.h);
  ctx.lineTo(b.x + b.w * 0.15, b.y + b.h * 0.3);
  ctx.quadraticCurveTo(b.x + b.w * 0.5, b.y - b.h * 0.06, b.x + b.w * 0.85, b.y + b.h * 0.3);
  ctx.lineTo(b.x + b.w * 0.85, b.y + b.h);
  ctx.stroke();
  if (state.marked) scratch(ctx, b.x + b.w * 0.3, b.y + b.h * 0.78, b.w * 0.4);
};

const tower: Painter = ({ ctx, box: b }) => {
  line(ctx, [
    [b.x + b.w * 0.28, b.y + b.h],
    [b.x + b.w * 0.38, b.y + b.h * 0.2],
    [b.x + b.w * 0.62, b.y + b.h * 0.2],
    [b.x + b.w * 0.72, b.y + b.h],
  ]);
  line(ctx, [
    [b.x + b.w * 0.3, b.y + b.h * 0.2],
    [b.x + b.w * 0.7, b.y + b.h * 0.2],
  ]);
  rect(ctx, b.x + b.w * 0.42, b.y + b.h * 0.04, b.w * 0.16, b.h * 0.16);
};

const plaqueProp: Painter = ({ ctx, box: b }) => rect(ctx, b.x, b.y, b.w, b.h);

const shard: Painter = ({ ctx, box: b, state }) => {
  const y = state.held ? b.y - b.h * 0.28 : b.y;
  ctx.beginPath();
  ctx.moveTo(b.x + b.w * 0.1, y + b.h * 0.85);
  ctx.lineTo(b.x + b.w * 0.55, y + b.h * 0.15);
  ctx.lineTo(b.x + b.w * 0.75, y + b.h * 0.8);
  ctx.closePath();
  ctx.stroke();
};

function scratch(ctx: CanvasRenderingContext2D, x: number, y: number, w: number): void {
  ctx.save();
  ctx.strokeStyle = PALETTE.scratch;
  ctx.lineWidth = WEIGHT.hair;
  line(ctx, [
    [x, y],
    [x + w, y - w * 0.12],
  ]);
  line(ctx, [
    [x + w * 0.1, y + w * 0.14],
    [x + w * 0.85, y + w * 0.02],
  ]);
  ctx.restore();
}

export const PAINTERS: Record<string, Painter> = {
  door,
  window: windowProp,
  chair,
  table,
  pencil,
  lamp,
  clock,
  painting,
  tree,
  stone,
  branch,
  bird,
  path,
  rock,
  boat,
  shell,
  water,
  lighthouse,
  mirror,
  hatch,
  switch: switchProp,
  monitor,
  cable,
  gravestone,
  tower,
  plaque: plaqueProp,
  shard,
};

/** Inscriptions: a single glyph scratched into a prop, drawn after its art. */
export function drawInscription(
  ctx: CanvasRenderingContext2D,
  box: Box,
  glyph: Verb,
  alpha: number,
): void {
  drawGlyph(ctx, glyph, box.x + box.w * 0.5, box.y + box.h * 0.18, Math.min(box.w, box.h) * 0.2, {
    color: PALETTE.scratch,
    width: WEIGHT.hair,
    alpha,
  });
}
