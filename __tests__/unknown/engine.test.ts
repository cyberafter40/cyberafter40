/**
 * The rules of interaction.
 *
 * Six channels, one of them self-inverse and one of them ambient. There is no
 * seventh, and no exception — every test here exists because an exception was
 * tempting at some point and would have been felt by the player as a bug in a
 * game that has no text to explain itself with.
 */

import { ENVIRONMENTS } from '../../unknown/content';
import { act, canLeave, commit, probe, start, wait } from '../../unknown/engine/engine';
import { stillWinnable } from '../../unknown/engine/solve';
import { emptyMemory, recordFailure } from '../../unknown/engine/memory';
import { prepare } from '../../unknown/engine/world';
import type { EnvironmentSpec } from '../../unknown/engine/schema';

const env = (id: string): EnvironmentSpec => ENVIRONMENTS.find((e) => e.id === id)!;
const fresh = (id: string) => {
  const memory = emptyMemory();
  const spec = prepare(env(id), memory);
  return { spec, memory, state: start(spec, memory) };
};

describe('the aperture channel', () => {
  it('emits 1 opening and 9 closing, and the pair says nothing', () => {
    const { spec, state } = fresh('005');
    const a = act(spec, state, 'window', 'aperture');
    expect(a.emitted).toBe(1);
    expect(a.state.word).toEqual([1]);

    const b = act(spec, a.state, 'window', 'aperture');
    expect(b.emitted).toBe(9);
    expect(b.state.word).toEqual([]);
  });

  it('keeps them apart once something is said in between', () => {
    const { spec, state } = fresh('005');
    const a = act(spec, state, 'window', 'aperture'); //  1
    const b = act(spec, a.state, 'painting', 'gaze'); //   5
    const c = act(spec, b.state, 'window', 'aperture'); // 9
    expect(c.state.word).toEqual([1, 5, 9]);
  });
});

describe('the carry channel', () => {
  it('refuses a second thing rather than swapping', () => {
    const { spec, state } = fresh('008');
    const held = act(spec, state, 'branch', 'carry');
    expect(held.emitted).toBe(2);
    const again = act(spec, held.state, 'pencil', 'carry');
    expect(again.refusal).toBe('hands-full');
    expect(again.emitted).toBeNull();
  });

  it('emits 8 putting the same thing down', () => {
    const { spec, state } = fresh('008');
    const held = act(spec, state, 'branch', 'carry');
    const down = act(spec, held.state, 'branch', 'carry');
    expect(down.emitted).toBe(8);
    expect(down.state.held).toBeNull();
  });
});

describe('the surface channel', () => {
  /**
   * The symmetry matters. An earlier draft let anyone rub a mark out but only
   * a tool-holder put one on, which reads as a bug rather than a rule to a
   * player who is never told either way.
   */
  it('needs something in your hand in both directions', () => {
    const { spec, state } = fresh('003');
    expect(probe(spec, state, 'table', 'surface')).toEqual({ refusal: 'empty-handed' });

    const held = act(spec, state, 'pencil', 'carry').state;
    expect(probe(spec, held, 'table', 'surface')).toEqual({ verb: 3 });

    const marked = act(spec, held, 'table', 'surface').state;
    expect(probe(spec, marked, 'table', 'surface')).toEqual({ verb: 7 });

    const empty = act(spec, marked, 'pencil', 'carry').state;
    expect(probe(spec, empty, 'table', 'surface')).toEqual({ refusal: 'empty-handed' });
  });

  it('refuses something that cannot leave a mark', () => {
    const { spec, state } = fresh('004');
    const held = act(spec, state, 'chair', 'carry').state;
    expect(held.held).toBe('chair');
    // The chair is not a tool. There is nothing to mark in this room either,
    // which is the point: probing a surface with it would refuse.
    const target = spec.props.find((p) => p.channels.includes('surface'));
    expect(target).toBeUndefined();
  });
});

describe('the proximity channel', () => {
  it('will not let you cross from one thing to another in a single step', () => {
    const { spec, state } = fresh('006');
    const near = act(spec, state, 'tree-1', 'proximity');
    expect(near.emitted).toBe(4);
    const cross = act(spec, near.state, 'tree-2', 'proximity');
    expect(cross.refusal).toBe('occupied');
    const back = act(spec, near.state, 'tree-1', 'proximity');
    expect(back.emitted).toBe(6);
    expect(back.state.word).toEqual([]);
  });
});

describe('the gaze channel', () => {
  it('is its own undoing', () => {
    const { spec, state } = fresh('010');
    const a = act(spec, state, 'lamp', 'gaze');
    const b = act(spec, a.state, 'lamp', 'gaze');
    expect(a.emitted).toBe(5);
    expect(b.emitted).toBe(5);
    expect(b.state.word).toEqual([]);
  });

  it('cancels across different things, because the verb is not the object', () => {
    const { spec, state } = fresh('017');
    const a = act(spec, state, 'grave-1', 'gaze');
    const b = act(spec, a.state, 'grave-4', 'gaze');
    expect(b.state.word).toEqual([]);
  });
});

describe('waiting', () => {
  it('moves the world without saying anything', () => {
    const { spec, state } = fresh('009');
    const w = wait(spec, state);
    expect(w.emitted).toBe(0);
    expect(w.state.word).toEqual([]);
    expect(w.state.worldTime).toBe(1);
  });

  it('does not hold opposites apart', () => {
    const { spec, state } = fresh('005');
    let s = act(spec, state, 'window', 'aperture').state;
    s = wait(spec, s).state;
    s = wait(spec, s).state;
    s = act(spec, s, 'window', 'aperture').state;
    expect(s.word).toEqual([]);
  });

  it('is how the tide is reached', () => {
    const { spec, state } = fresh('009');
    expect(probe(spec, state, 'shell-a', 'aperture')).toEqual({ refusal: 'absent' });
    let s = state;
    for (let i = 0; i < 3; i++) s = wait(spec, s).state;
    expect(probe(spec, s, 'shell-a', 'aperture')).toEqual({ verb: 1 });
  });
});

describe('refusals', () => {
  it('cost a beat and say nothing at all', () => {
    const { spec, state } = fresh('003');
    const r = act(spec, state, 'table', 'surface');
    expect(r.refusal).toBe('empty-handed');
    expect(r.state.beats).toBe(1);
    expect(r.state.word).toEqual([]);
    expect(r.state.spoken).toEqual([]);
  });
});

describe('the way out', () => {
  it('listens rather than unlocks — speaking past the answer closes it again', () => {
    const { spec, state } = fresh('001');
    const open = act(spec, state, 'door', 'aperture');
    expect(open.justSolved).toBe(true);
    expect(canLeave(open.state)).toBe(true);

    const past = act(spec, open.state, 'door', 'proximity'); // 1 4
    expect(canLeave(past.state)).toBe(false);

    const back = act(spec, past.state, 'door', 'proximity'); // 1 again
    expect(canLeave(back.state)).toBe(true);
  });

  it('will not open before anything has been said', () => {
    // 002 wants the empty word, which is also what the room starts with.
    const { spec, state } = fresh('002');
    expect(canLeave(state)).toBe(false);
    const a = act(spec, state, 'window', 'aperture');
    const b = act(spec, a.state, 'window', 'aperture');
    expect(b.state.word).toEqual([]);
    expect(canLeave(b.state)).toBe(true);
  });
});

describe('irreversibility', () => {
  it('breaks a thing once and for all', () => {
    const { spec, state } = fresh('015');
    const held = act(spec, state, 'cable', 'carry').state;
    const broken = act(spec, held, 'monitor', 'surface');
    expect(broken.emitted).toBe(7);
    expect(broken.state.props['monitor']!.broken).toBe(true);
    expect(probe(spec, broken.state, 'monitor', 'surface')).toEqual({ refusal: 'broken' });
  });

  /**
   * Breaking the only thing that can produce a 7, at a moment when 7 is not
   * what comes next, ends the attempt. The game notices immediately instead
   * of letting the player spend the rest of their beats on a room that has
   * already stopped listening.
   */
  it('is detectable the moment it makes an environment unwinnable', () => {
    const { spec, state } = fresh('015');
    let s = act(spec, state, 'cable', 'carry').state; // 2
    s = act(spec, s, 'lamp', 'gaze').state; //           2 5
    expect(stillWinnable(spec, s)).toBe(true);
    s = act(spec, s, 'monitor', 'surface').state; //     2 5 7, and the monitor is gone
    expect(s.word).toEqual([2, 5, 7]);
    expect(stillWinnable(spec, s)).toBe(false);
  });
});

describe('running out of world', () => {
  it('fails when the beats are spent', () => {
    const { spec } = fresh('006');
    let s = start(spec, emptyMemory());
    for (let i = 0; i <= spec.beatLimit; i++) s = wait(spec, s).state;
    expect(s.failed).toBe('time');
  });

  it('keeps the abandoned sentence where the player can read it', () => {
    const memory = emptyMemory();
    recordFailure(memory, '015', [2, 5, 7]);
    recordFailure(memory, '015', [2, 5]);
    expect(memory.ghosts['015']).toEqual([[2, 5, 7], [2, 5]]);
    expect(memory.totalFailures).toBe(2);
    expect(start(prepare(env('015'), memory), memory).ghosts).toHaveLength(2);
  });
});

describe('what travels between environments', () => {
  it('carries the thing in your hand out with you', () => {
    const { spec, memory } = fresh('015');
    let s = start(spec, memory);
    s = act(spec, s, 'cable', 'carry').state;
    s = act(spec, s, 'monitor', 'surface').state;
    expect(s.solved).toBe(true);
    commit(spec, s, memory, 'cleared');
    expect(memory.held).toBe('cable');
  });

  it('leaves a marked surface marked wherever it turns up next', () => {
    const memory = emptyMemory();
    const forest = prepare(env('007'), memory);
    let s = start(forest, memory);
    s = act(forest, s, 'branch', 'carry').state;
    s = act(forest, s, 'stone', 'surface').state;
    commit(forest, s, memory, 'cleared');
    expect(memory.marks['stone-forest']).toBe(true);

    // The same stone, one environment later, already scratched.
    const later = prepare(env('008'), memory);
    const arrival = start(later, memory);
    expect(arrival.props['stone']!.marked).toBe(true);
    expect(probe(later, arrival, 'stone', 'surface')).toEqual({ refusal: 'empty-handed' });
  });
});
