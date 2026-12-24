import { type Rng } from './rng';

/**
 * Patterns are half bars written as eight 16th-note tokens. A quarter-note's worth can
 * instead be a sextuplet: "[t t t t t t]". Tokens describe gestures, not notes, so the
 * same pattern can be replayed over any chord and still sound like the same idea.
 *
 *   B  bass note            F  fifth/octave bass      0-3  voicing note, low to high
 *   S  full chord           U  upper part of chord    C c  same, but chopped short
 *   D  double-stop with a grace hammer-on             d    plain double-stop
 *   +  step up   -  step down   =  settle on the nearest chord tone
 *   ^  hammer up v  pull down (same string if possible)
 *   <  drop down to start a climb
 *   L  low shell, bass plus one (the 7th, usually)    X  full-string chop
 *   m  after a bass, voice or shell token: palm mute it, e.g. Bm 1m Lm
 *   x  muted strum          .  let it ring            r    rest
 */
export type Texture = 'cascade' | 'cell' | 'chordMelody' | 'groove' | 'spread' | 'legato' | 'drive' | 'stabs';
type Level = 1 | 2 | 3;
type Entry = [Level, string];
interface PatternSet {
  open: Entry[];
  mid: Entry[];
  end: Entry[];
}

export const PATTERNS: Record<Texture, PatternSet> = {
  cascade: {
    open: [
      [1, 'B . 2 . 3 . - .'], [1, 'B . 1 2 3 . . -'],
      [2, 'B 1 2 3 v . 2 .'], [2, 'B 1 2 3 . - v .'], [2, 'B . 2 3 . + v .'],
      [3, 'B 1 2 3 v v 2 .'], [3, 'B 1 2 3 ^ v - v'], [3, 'B 2 3 ^ v - v 2'],
    ],
    mid: [
      [1, 'F . 3 . 2 . . .'], [1, 'B . 2 . 3 . . .'],
      [2, '1 . 3 2 . - v .'], [2, 'B . 2 3 . . ^ v'], [2, 'B 1 2 3 . . . -'],
      [3, 'B 1 2 3 . . + v'], [3, 'F 2 3 . + v - v'], [3, '1 2 3 + v - v 2'],
    ],
    end: [
      [1, 'B . U . . . . .'], [2, 'B . U . . - v -'], [2, 'B 1 2 3 . . . .'],
      [3, 'B 1 2 3 [+ v - v - v]'], [3, 'S . . D . + v -'],
    ],
  },
  cell: {
    open: [
      [1, 'B . 2 3 . 1 2 .'], [1, 'B . 2 . 3 . 2 .'],
      [2, 'B 2 3 1 2 3 1 2'], [2, 'B 1 2 3 . 3 2 1'], [2, '3 2 1 B 3 2 1 B'],
      [3, 'B 3 2 3 1 3 2 3'], [3, 'B 2 1 3 2 B 2 3'], [3, '3 2 1 B 3 2 1 B'],
    ],
    mid: [
      [1, '3 . 2 1 . 2 3 .'], [2, '3 1 2 3 1 2 - 2'], [2, 'B 1 2 3 + 3 2 1'],
      [2, '3 2 1 B + 2 1 B'], [3, 'B 3 2 + 1 + 2 3'], [3, '3 2 1 B + v 1 B'],
    ],
    end: [
      [1, 'B . 2 . U . . .'], [2, '3 2 1 B U . . .'], [3, 'B 1 2 3 + v - v'], [3, '3 2 1 B [+ v - v - v]'],
    ],
  },
  chordMelody: {
    open: [
      [1, 'S . . . 3 . - .'], [1, 'B . U . . . D .'],
      [2, 'S . . D . + v .'], [2, 'B . U . D . - v'], [2, 'S . . . + v - .'],
      [3, 'B x U D . + v -'], [3, 'S . D + v . D .'], [3, 'B 2 U . D v + v'],
    ],
    mid: [
      [1, 'd . . . - . . .'], [2, 'D . . + v . - .'], [2, 'B . U . . + v -'],
      [3, 'D . + v - v 2 .'], [3, 'B . D . d . + v'],
    ],
    end: [
      [1, 'S . . . . . . .'], [2, 'S . . . r . + v'], [3, 'D . d . [+ v - v - v]'], [3, 'S . . . + ^ + v'],
    ],
  },
  groove: {
    open: [
      [1, 'S . . c r . B .'], [2, 'C r x U . x B x'], [2, 'S . x c r . D .'],
      [3, 'C x x U . D . v'], [3, 'B x C x . D + v'], [3, 'S . x c x B x D'],
    ],
    mid: [
      [1, 'r . U . . . - .'], [2, 'x . U . D . v .'], [2, 'r . c x U . + v'],
      [3, 'x U . D v + v x'], [3, 'B x c x D . + v'],
    ],
    end: [
      [1, 'r . S . . . . .'], [2, 'x . c . S . . .'], [3, 'r . D . d . D v'], [3, 'B x c . [+ v - v - v]'],
    ],
  },
  spread: {
    open: [
      [1, 'B . . . 3 . . .'], [1, 'B . 2 . . . 3 .'], [2, 'B . 3 . 1 . 2 .'],
      [2, 'B . . 3 . . 2 .'], [3, 'B . 3 . 1 2 . 3'],
    ],
    mid: [
      [1, 'U . . . - . . .'], [1, 'U . . . 3 . - .'], [2, 'F . U . . . - .'],
      [2, 'd . . . + . v .'], [3, 'B . U . 3 . + v'],
    ],
    end: [[1, 'S . . . . . . .'], [2, 'U . . . 2 . 1 .'], [3, 'S . . . . . + v']],
  },
  legato: {
    open: [
      [1, 'B . 2 . 3 . + .'], [2, 'B 1 2 3 ^ v . .'], [2, 'B 2 3 ^ v . - .'],
      [3, 'B 1 2 3 [< ^ + ^ + ^]'], [3, 'B 1 2 3 [^ v - v - v]'],
    ],
    mid: [
      [1, '= . . . - . . .'], [2, '+ . . . v . - .'], [3, '+ . . . . v - v'],
      [3, '[+ v - v - v] = . . .'], [3, 'B 2 3 + v . - v'],
    ],
    end: [[1, 'S . . . . . . .'], [2, '= . . D . . + v'], [3, 'B 1 2 3 [< ^ + ^ + v]']],
  },
  // Palm-muted climb up the chord that opens into a pull-off melody.
  drive: {
    open: [
      [1, 'Bm . 1m . 3 . - .'], [1, 'Bm . 2m . 3 . . -'],
      [2, 'Bm 1m 2 3 v . Bm .'], [2, 'Bm 1m 2m ^ v . - v'], [2, 'Bm Bm 1m 2 3 . v .'], [2, 'Bm 1m 2 ^ v . 3 .'],
      [3, 'Bm 1m 2 ^ v v Bm 3'], [3, 'Bm 1m 2m 3 ^ v - v'], [3, 'Bm 1m 2m 3 [+ v v + v v]'], [3, 'Bm 1m 2 3 v - Bm 1m'],
    ],
    mid: [
      [1, '2m . 3 . - . . .'], [1, 'Bm . 3 . 2m . 3 .'],
      [2, 'Bm . 3 v Bm . 3 v'], [2, 'Bm 1m 2 ^ v . - .'], [2, 'Lm . 3 v - . 2m .'],
      [3, '1m 2 3 ^ v - v Bm'], [3, '+ v - Bm 1m 2 3 v'], [3, 'Bm 1m 2 3 Bm 1m 2 3'], [3, 'Bm 3 v Bm 3 v + v'],
    ],
    end: [
      [1, 'L . . L . . L .'], [2, 'L . . L . . + v'], [2, 'S . x x L . L .'],
      [3, 'L . L . [+ v - v - v]'], [3, 'Bm 1m 2 3 [< ^ + ^ + ^]'], [3, 'L X X L + v - v'],
    ],
  },
  // Syncopated shells and chord stabs with chops in the gaps.
  stabs: {
    open: [
      [1, 'L . . L . . L .'], [1, 'S . . . L . L .'],
      [2, 'L . . L . X X L'], [2, 'S . . S . . U .'], [2, 'L . X L . X L .'],
      [3, 'S S . x U U U x'], [3, 'L . X L X . L X'], [3, 'S S S . X X U U'], [3, 'L Lm Lm L Lm Lm L X'],
    ],
    mid: [
      [1, 'L . . . L . . .'], [2, 'L . X X L . + v'], [2, 'U . x U . x D .'],
      [3, 'x x U U x U + v'], [3, 'L L X L . + v -'], [3, 'U U U . D . + v'],
    ],
    end: [
      [1, 'S . . . . . . .'], [2, 'S . . L . . L .'], [3, 'S . X . [+ v - v - v]'], [3, 'L L . L L . L L'],
    ],
  },
};

/** Supporting parts for the second guitar. */
export const PADS: string[][] = [
  ['S . . . . . . .', '. . . . . . . .'],
  ['S . . . . . . .', 'r . U . . . . .'],
  ['r . S . . . . .', '. . . . U . . .'],
  ['0 1 2 3 . . . .', '. . . . . . . .'],
  ['r . . . S . . .', '. . . . . . 3 .'],
];

export interface Gesture {
  token: string;
  /** Ticks from the start of the half bar. */
  at: number;
}

const cache = new Map<string, Gesture[]>();

export function parsePattern(text: string): Gesture[] {
  const hit = cache.get(text);
  if (hit) return hit;
  const out: Gesture[] = [];
  let at = 0;
  let unit = 240;
  for (const raw of text.replace(/([[\]])/g, ' $1 ').trim().split(/\s+/)) {
    if (raw === '[') unit = 160;
    else if (raw === ']') unit = 240;
    else {
      if (raw !== '.') out.push({ token: raw, at });
      at += unit;
    }
  }
  if (at !== 1920) throw new Error(`Pattern "${text}" is ${at / 240} steps, expected 8`);
  cache.set(text, out);
  return out;
}

const LEVEL_WEIGHTS: Record<number, [number, number, number]> = {
  1: [1, 0, 0], 2: [1, 1, 0], 3: [0.4, 1.4, 0.4], 4: [0, 1, 1.2], 5: [0, 0.3, 1.5],
};

function choose(entries: Entry[], complexity: number, swing: boolean, rng: Rng, not?: string): string {
  const usable = entries.filter(([, p]) => !(swing && p.includes('[')));
  const weights = LEVEL_WEIGHTS[complexity];
  const scored = usable.map(([level, p]) => [p, p === not ? 0 : weights[level - 1]] as const);
  if (scored.some(([, w]) => w > 0)) return rng.weighted(scored);
  return rng.pick(usable)[1];
}

/**
 * Lays out a section as [first half, second half] per bar.
 * The form is a b a c, then a b a' d: say it, answer it, say it again, change the ending.
 */
export function layoutSection(
  texture: Texture, bars: number, complexity: number, swing: boolean, rng: Rng,
): [string, string][] {
  const set = PATTERNS[texture];
  const pick = (part: keyof PatternSet, not?: string) => choose(set[part], complexity, swing, rng, not);
  const o1 = pick('open');
  const o2 = rng.chance(0.6) ? o1 : pick('open', o1);
  const m1 = pick('mid');
  const m2 = pick('mid', m1);
  const a: [string, string] = [o1, m1];
  const b: [string, string] = [o2, m2];
  const first: [string, string][] = [a, b, a, [o1, pick('end')]];
  if (bars <= 4) return first.slice(0, bars);
  const busier = Math.min(5, complexity + 1);
  return [...first, a, b, [o1, choose(set.mid, busier, swing, rng, m1)], [o2, choose(set.end, busier, swing, rng)]];
}
