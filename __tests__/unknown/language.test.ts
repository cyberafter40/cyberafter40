/**
 * The language itself.
 *
 * These tests are the reason a player can work the rules out on paper and
 * trust the answer. If reduction were not confluent, or if a glyph were not
 * exactly its opposite upside down, the game would be lying to anyone who
 * took it seriously — and taking it seriously is the only way to finish it.
 */

import { canonicalGlyph, GLYPHS, rot180, sameShape, type Glyph } from '../../unknown/engine/glyphs';
import { inverse, opposes, VERBS, type Verb } from '../../unknown/engine/verbs';
import {
  commonPrefix,
  formatWord,
  invert,
  parseWord,
  reduce,
  sameWord,
  speak,
} from '../../unknown/engine/word';

describe('the inverse law', () => {
  it('pairs every verb with the one that sums to ten', () => {
    for (const v of VERBS) {
      if (v === 0) expect(inverse(v)).toBe(0);
      else expect(v + inverse(v)).toBe(10);
    }
  });

  it('makes 5 its own opposite and 0 nobody’s', () => {
    expect(inverse(5)).toBe(5);
    expect(opposes(5, 5)).toBe(true);
    expect(opposes(0, 0)).toBe(false);
  });
});

describe('reduction', () => {
  it('drops silence', () => {
    expect(reduce([0, 0, 1, 0])).toEqual([1]);
  });

  it('annihilates opposites', () => {
    expect(reduce([1, 9])).toEqual([]);
    expect(reduce([5, 5])).toEqual([]);
    expect(reduce([2, 8])).toEqual([]);
  });

  it('annihilates nested opposites', () => {
    expect(reduce([4, 1, 9, 6])).toEqual([]);
    expect(reduce([2, 4, 1, 9, 6, 8])).toEqual([]);
  });

  it('does not annihilate repetition — this is the point of environment 013', () => {
    expect(reduce([1, 1, 7])).toEqual([1, 1, 7]);
    expect(reduce([3, 3])).toEqual([3, 3]);
  });

  it('keeps opposites apart when something is said between them', () => {
    expect(reduce([1, 5, 9])).toEqual([1, 5, 9]);
    expect(reduce([2, 3, 8])).toEqual([2, 3, 8]);
  });

  it('treats waiting as no separation at all', () => {
    expect(reduce([2, 0, 0, 8])).toEqual([]);
  });

  /**
   * Confluence. The player reduces left to right as they play; anyone working
   * it out on paper will cancel whichever pair they happen to notice first.
   * Those two procedures have to agree on every word, or the game is unfair to
   * exactly the people playing it properly.
   */
  it('reaches the same reduced form whatever order pairs are cancelled', () => {
    const randomCancel = (word: Verb[]): Verb[] => {
      const w = [...word].filter((v) => v !== 0);
      for (;;) {
        const spots: number[] = [];
        for (let i = 0; i + 1 < w.length; i++) {
          const a = w[i]!;
          const b = w[i + 1]!;
          if (opposes(a, b)) spots.push(i);
        }
        if (spots.length === 0) return w;
        const at = spots[Math.floor(Math.random() * spots.length)]!;
        w.splice(at, 2);
      }
    };

    let seed = 20260901;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;

    for (let trial = 0; trial < 500; trial++) {
      const len = 1 + Math.floor(rnd() * 14);
      const word: Verb[] = Array.from(
        { length: len },
        () => Math.floor(rnd() * 10) as Verb,
      );
      expect(randomCancel(word)).toEqual(reduce(word));
    }
  });

  it('is what `speak` maintains incrementally', () => {
    let seed = 7;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let trial = 0; trial < 300; trial++) {
      const word: Verb[] = Array.from(
        { length: 1 + Math.floor(rnd() * 12) },
        () => Math.floor(rnd() * 10) as Verb,
      );
      let online: Verb[] = [];
      for (const v of word) online = speak(online, v);
      expect(online).toEqual(reduce(word));
    }
  });
});

describe('inversion', () => {
  it('undoes a word', () => {
    const w: Verb[] = [2, 3, 8, 1];
    expect(reduce([...w, ...invert(w)])).toEqual([]);
  });

  it('is what environment 018 asks for', () => {
    expect(formatWord(invert(parseWord('238')))).toBe('278');
  });

  it('is what the corridor’s shadow shows', () => {
    expect(formatWord(invert(parseWord('4136')))).toBe('4796');
  });

  it('is what the lake’s reflection shows', () => {
    expect(formatWord(invert(parseWord('241')))).toBe('968');
  });
});

describe('glyphs', () => {
  const same = (a: Glyph, b: Glyph) => expect(sameShape(a, b)).toBe(true);

  /**
   * The whole design rests on this: a glyph turned upside down is its
   * opposite. Not as a mnemonic — as the implementation.
   */
  it('turns into its opposite when rotated 180 degrees', () => {
    for (const v of VERBS) {
      same(rot180(GLYPHS[v]), GLYPHS[inverse(v)]);
    }
  });

  it('gives rotational symmetry to exactly the two self-inverse verbs', () => {
    const symmetric = VERBS.filter((v) => sameShape(rot180(GLYPHS[v]), GLYPHS[v]));
    expect(symmetric).toEqual([0, 5]);
  });

  it('gives every verb a shape of its own', () => {
    const shapes = VERBS.map((v) => canonicalGlyph(GLYPHS[v]));
    expect(new Set(shapes).size).toBe(10);
  });

  it('draws every verb as something', () => {
    for (const v of VERBS) {
      const g = GLYPHS[v];
      expect(g.strokes.length + g.dots.length).toBeGreaterThan(0);
    }
  });
});

describe('prefix reporting', () => {
  it('measures how far into the target a player has got', () => {
    expect(commonPrefix([2, 3], [2, 3, 8])).toBe(2);
    expect(commonPrefix([8, 3], [2, 3, 8])).toBe(0);
    expect(sameWord([2, 3, 8], [2, 3, 8])).toBe(true);
  });
});
