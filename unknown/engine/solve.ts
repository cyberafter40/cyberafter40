/**
 * An exhaustive solver over environment states.
 *
 * It exists for three reasons, in order of importance:
 *
 *  1. It is the fairness guarantee. Every environment in the game is run
 *     through it by the test suite, so "this puzzle has no solution" and
 *     "this puzzle has a solution nobody could reach in the time allowed"
 *     are build failures rather than player experiences.
 *  2. It finds unintended alternate solutions, which is the other half of
 *     fairness: a puzzle that can be passed without understanding it teaches
 *     the player nothing.
 *  3. At runtime it detects the moment an environment becomes unwinnable —
 *     a pane broken that was needed, a tide missed — so the game can end the
 *     attempt immediately instead of letting the player spend their remaining
 *     beats on a room that has already refused them.
 *
 * The search is a plain BFS. Environments have a handful of props with boolean
 * flags and a beat budget under thirty, so the reachable space is small; the
 * node cap is a guard against an authoring mistake, not a real limit.
 */

import type { Channel } from './verbs';
import { act, type EnvState, isPresent, phaseOf, wait } from './engine';
import type { EnvironmentSpec } from './schema';

const CHANNELS: readonly Channel[] = ['aperture', 'carry', 'proximity', 'surface', 'gaze'];

export interface Move {
  propId: string | null; // null = wait
  channel: Channel | null;
}

export interface SolveReport {
  solvable: boolean;
  /** Shortest solution found, as moves. */
  shortest: Move[] | null;
  /** Distinct reduced-word solutions reachable, capped. */
  distinctSolutions: string[];
  nodes: number;
  exhausted: boolean;
}

function key(env: EnvironmentSpec, s: EnvState): string {
  const flags = Object.entries(s.props)
    .map(([id, p]) => `${id}:${+p.open}${+p.held}${+p.near}${+p.marked}${+p.broken}`)
    .join('|');
  const clock = env.cycle ? s.worldTime % (env.cycle * 2) : 0;
  // Beats are deliberately not part of the key. BFS explores one beat at a
  // time, so every node in a level has the same budget spent, and merging
  // across levels can only ever discard a longer route to a state we already
  // reached sooner.
  //
  // Whether the player has spoken at all IS part of it. Environments whose
  // target reduces to nothing — open a window and close it again — pass
  // through a world identical to the one they started in, and the only thing
  // separating "solved" from "not started" is that something was said and
  // then taken back.
  return `${flags}#${s.word.join('')}#${s.held ?? '-'}#${clock}#${s.voiced > 0 ? 'v' : '-'}`;
}

function moves(env: EnvironmentSpec, s: EnvState): Move[] {
  const out: Move[] = [{ propId: null, channel: null }];
  for (const p of env.props) {
    if (!isPresent(env, p, s)) continue;
    for (const c of CHANNELS) {
      if (p.channels.includes(c)) out.push({ propId: p.id, channel: c });
    }
  }
  return out;
}

function apply(env: EnvironmentSpec, s: EnvState, m: Move) {
  return m.propId === null || m.channel === null ? wait(env, s) : act(env, s, m.propId, m.channel);
}

export function solve(
  env: EnvironmentSpec,
  from: EnvState,
  options: { maxNodes?: number; collectSolutions?: number } = {},
): SolveReport {
  const maxNodes = options.maxNodes ?? 400_000;
  const wantSolutions = options.collectSolutions ?? 0;

  const seen = new Set<string>([key(env, from)]);
  let frontier: { state: EnvState; path: Move[] }[] = [{ state: from, path: [] }];
  let shortest: Move[] | null = null;
  const solutions = new Set<string>();
  let nodes = 0;

  while (frontier.length > 0 && nodes < maxNodes) {
    const nextFrontier: { state: EnvState; path: Move[] }[] = [];
    for (const node of frontier) {
      for (const m of moves(env, node.state)) {
        nodes++;
        if (nodes >= maxNodes) return { solvable: shortest !== null, shortest, distinctSolutions: [...solutions], nodes, exhausted: false };

        const r = apply(env, node.state, m);
        if (r.state.failed) continue;
        const k = key(env, r.state);
        if (seen.has(k)) continue;
        seen.add(k);

        const path = [...node.path, m];
        if (r.state.solved) {
          if (!shortest) shortest = path;
          if (wantSolutions > 0) {
            solutions.add(path.map((x) => `${x.propId ?? '_'}.${x.channel ?? 'wait'}`).join(' '));
            if (solutions.size >= wantSolutions) {
              return { solvable: true, shortest, distinctSolutions: [...solutions], nodes, exhausted: false };
            }
          } else {
            return { solvable: true, shortest, distinctSolutions: [], nodes, exhausted: false };
          }
        }
        nextFrontier.push({ state: r.state, path });
      }
    }
    frontier = nextFrontier;
  }
  return { solvable: shortest !== null, shortest, distinctSolutions: [...solutions], nodes, exhausted: true };
}

/**
 * Cheap reachability check for the running game: is there still any way to
 * reach the target from here, within the beats that remain?
 */
export function stillWinnable(env: EnvironmentSpec, s: EnvState): boolean {
  if (s.solved) return true;
  if (s.failed) return false;
  return solve(env, s, { maxNodes: 60_000 }).solvable;
}

/** Human-readable move list, for test failures and the playtest log. */
export function describe(env: EnvironmentSpec, path: Move[] | null): string {
  if (!path) return '(no solution)';
  return path
    .map((m) => (m.propId === null ? 'wait' : `${m.channel}(${m.propId})`))
    .join(' → ');
}

export { phaseOf };
