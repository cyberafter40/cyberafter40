/**
 * The shapes environments are written in.
 *
 * Environments are data. There is no per-environment code anywhere in this
 * project — adding one means adding a JSON file and nothing else. The engine
 * has no idea which environment it is running, and the renderer has no idea
 * what solving one means.
 */

import type { Channel, Verb } from './verbs';

export type Family = 'ROOM' | 'FOREST' | 'WATER' | 'FACILITY' | 'SURREAL';

/**
 * Archetypes the renderer knows how to draw. Content may only use these; the
 * validator rejects anything else, so a typo in a JSON file fails a test
 * rather than producing an invisible prop.
 */
export const ARCHETYPES = [
  'door', 'window', 'chair', 'table', 'pencil', 'lamp', 'clock', 'painting',
  'tree', 'stone', 'branch', 'bird', 'path',
  'rock', 'boat', 'shell', 'water', 'lighthouse', 'mirror',
  'hatch', 'switch', 'monitor', 'cable',
  'gravestone', 'tower', 'plaque', 'shard',
] as const;
export type Archetype = (typeof ARCHETYPES)[number];

/** Everything the world can remember about one prop. */
export interface PropState {
  open: boolean;
  held: boolean;
  near: boolean;
  marked: boolean;
  broken: boolean;
  gone: boolean;
}

export interface PropSpec {
  id: string;
  archetype: Archetype;
  /** Scene coordinates, 0..1, origin top-left. */
  at: readonly [number, number];
  scale?: number;
  channels: readonly Channel[];
  state?: Partial<PropState>;
  /**
   * When set, this prop's `marked` flag survives leaving the environment and
   * is shared by every prop anywhere carrying the same key. This is how a
   * stone scratched in one clearing is found scratched in another.
   */
  memoryKey?: string;
  /** Can be held and used to mark, erase or break. */
  tool?: boolean;
  /** `surface` on this prop is one-way and permanent: it breaks. */
  destructible?: boolean;
  role?: 'exit' | 'plaque' | 'ghost' | 'reflector';
  /** Present only during these world phases. Omitted means always. */
  phases?: readonly number[];
  /** Digits inscribed on the prop, for plaques and gravestones. */
  label?: string;
  /** A single glyph scratched into the prop. */
  glyph?: Verb;
  /** Draw this prop's neighbours rotated 180 degrees inside it. */
  reflects?: boolean;
}

export interface EnvironmentSpec {
  id: string;
  /** What the player reads over the way out. Never parsed for truth. */
  plaque: string | null;
  /**
   * Which alphabet the plaque is written in.
   *
   * Digits everywhere, for the whole game, because a number over a door reads
   * as a label and the player needs it to. Exactly one environment asks for
   * glyphs — and by then the player knows both alphabets are the same ten
   * characters, which is the only reason that environment works.
   */
  plaqueAs?: 'digits' | 'glyphs';
  /**
   * The word the way out is waiting for, before reduction.
   * `@transcript` means "computed from what this player has said so far".
   */
  target: string;
  family: Family;
  title: string;
  /** Beats before the environment gives up. Refusals and waits both cost one. */
  beatLimit: number;
  /** Beats per world phase. Omitted means the world does not move. */
  cycle?: number;
  /** An item the player is handed on arrival. */
  startsHolding?: string;
  /** Carried archetypes that may materialise here. Others wait outside. */
  accepts?: readonly string[];
  /** Where a carried item is placed if accepted. */
  acceptAt?: readonly [number, number];
  /** Prop that failed utterances are scratched into. */
  ghostSurface?: string;
  /** Is the utterance visible as scratches along the ground here. */
  trace: boolean;
  props: readonly PropSpec[];
}

export const DEFAULT_PROP_STATE: PropState = {
  open: false,
  held: false,
  near: false,
  marked: false,
  broken: false,
  gone: false,
};

/**
 * Structural validation. Not a style check — every rule here corresponds to a
 * way an environment could be silently unplayable.
 */
export function validateEnvironment(env: EnvironmentSpec): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();

  if (!/^\d{3}$/.test(env.id)) problems.push(`${env.id}: id must be three digits`);
  if (env.beatLimit < 1) problems.push(`${env.id}: beatLimit must be positive`);
  if (env.target !== '@transcript' && !/^\d+$/.test(env.target)) {
    problems.push(`${env.id}: target "${env.target}" is not digits`);
  }

  for (const p of env.props) {
    if (ids.has(p.id)) problems.push(`${env.id}: duplicate prop id "${p.id}"`);
    ids.add(p.id);
    if (!(ARCHETYPES as readonly string[]).includes(p.archetype)) {
      problems.push(`${env.id}/${p.id}: unknown archetype "${p.archetype}"`);
    }
    if (p.at[0] < 0 || p.at[0] > 1 || p.at[1] < 0 || p.at[1] > 1) {
      problems.push(`${env.id}/${p.id}: position off-scene`);
    }
    if (p.channels.length === 0 && !p.role) {
      problems.push(`${env.id}/${p.id}: no channels and no role — the player cannot see it matter`);
    }
    if (p.destructible && !p.channels.includes('surface')) {
      problems.push(`${env.id}/${p.id}: destructible without a surface channel can never be broken`);
    }
  }

  const exits = env.props.filter((p) => p.role === 'exit');
  if (exits.length !== 1) problems.push(`${env.id}: needs exactly one exit, found ${exits.length}`);

  if (env.ghostSurface && !ids.has(env.ghostSurface)) {
    problems.push(`${env.id}: ghostSurface "${env.ghostSurface}" is not a prop here`);
  }
  if (env.startsHolding && !ids.has(env.startsHolding)) {
    problems.push(`${env.id}: startsHolding "${env.startsHolding}" is not a prop here`);
  }
  return problems;
}
