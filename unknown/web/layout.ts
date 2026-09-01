/**
 * Where a prop is, and where its channels are.
 *
 * One layout rule, applied to everything in the game without exception:
 *
 *   the top of a thing is for looking at it
 *   the middle is for opening it, or for marking it
 *   the bottom is for picking it up
 *   the ground in front of it is for going there
 *
 * Nobody is told this. It is the same on a door, a gravestone and a boat, in
 * every environment, from the first minute — so it is learnable by anyone who
 * clicks two things and notices they behaved the same way.
 *
 * Regions never overlap and are never smaller than a thumb. A player who
 * cannot finish this game should be stuck on the language, never on the mouse.
 */

import type { Channel } from '../engine/verbs';
import type { PropSpec } from '../engine/schema';
import type { Box } from './props';

/** Top to bottom. Proximity is not here: it lives on the ground below. */
const BANDS: readonly Channel[] = ['gaze', 'aperture', 'surface', 'carry'];

const MIN_TOUCH = 44;

/** Width relative to height, per archetype. */
const ASPECT: Record<string, number> = {
  door: 0.62, window: 0.9, chair: 0.9, table: 1.5, pencil: 1.3, lamp: 1.0,
  clock: 1.0, painting: 1.2, tree: 0.85, stone: 1.2, branch: 1.6, bird: 1.6,
  path: 1.0, rock: 1.4, boat: 1.6, shell: 1.2, water: 3.0, lighthouse: 0.7,
  mirror: 0.8, hatch: 1.0, switch: 0.7, monitor: 1.1, cable: 1.4,
  gravestone: 0.8, tower: 0.8, plaque: 1.8, shard: 0.9,
};

export interface PropLayout {
  spec: PropSpec;
  box: Box;
  regions: { channel: Channel; box: Box }[];
}

export interface SceneMetrics {
  width: number;
  height: number;
  unit: number;
}

/**
 * A busy shore cannot use the same scale as an empty room.
 *
 * Props are drawn smaller as a scene gets more crowded, which keeps the shore
 * legible without making the first room look like a diagram. The floor of 0.09
 * is where a prop stops being able to carry a 44px hit box comfortably; below
 * that, `layoutProp` grows it back and accepts the overlap.
 */
export function metricsFor(width: number, height: number, propCount = 4): SceneMetrics {
  const crowd = Math.sqrt(4 / Math.max(1, propCount));
  const unit = Math.min(width, height) * Math.min(0.19, Math.max(0.085, 0.19 * crowd));
  return { width, height, unit };
}

export function layoutProp(spec: PropSpec, m: SceneMetrics): PropLayout {
  const bands = BANDS.filter((c) => spec.channels.includes(c));
  const scale = spec.scale ?? 1;

  const baseH = m.unit * scale;
  // Grow rather than crowd: a prop with four channels is drawn big enough to
  // carry four honest hit boxes.
  const h = Math.max(baseH, bands.length * MIN_TOUCH);
  const w = h * (ASPECT[spec.archetype] ?? 1);

  const cx = spec.at[0] * m.width;
  const cy = spec.at[1] * m.height;
  const box: Box = { x: cx - w / 2, y: cy - h / 2, w, h };

  const regions: { channel: Channel; box: Box }[] = [];
  const bandH = bands.length > 0 ? h / bands.length : 0;
  bands.forEach((channel, i) => {
    regions.push({ channel, box: { x: box.x, y: box.y + i * bandH, w, h: bandH } });
  });

  if (spec.channels.includes('proximity')) {
    const padH = Math.max(MIN_TOUCH * 0.8, h * 0.3);
    regions.push({ channel: 'proximity', box: { x: box.x, y: box.y + h, w, h: padH } });
  }

  return { spec, box, regions };
}

export function hit(layouts: readonly PropLayout[], x: number, y: number):
  | { propId: string; channel: Channel }
  | null {
  // Last drawn is nearest, so it wins.
  for (let i = layouts.length - 1; i >= 0; i--) {
    const l = layouts[i]!;
    for (const r of l.regions) {
      if (x >= r.box.x && x <= r.box.x + r.box.w && y >= r.box.y && y <= r.box.y + r.box.h) {
        return { propId: l.spec.id, channel: r.channel };
      }
    }
  }
  return null;
}
