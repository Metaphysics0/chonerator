import { type Rng } from './rng';

/**
 * A pattern is one bar in two halves, "first half | second half", each of eight 16th-note tokens.
 * A quarter-note's worth can instead be a sextuplet: "[t t t t t t]". Tokens describe gestures,
 * not notes, so a pattern can be played over any chord and still sound like the same idea.
 *
 *   B  bass note             F  fifth/octave bass      0-3  voicing note, low to high
 *   S  full chord            U  upper part of chord    C c  same, but chopped short
 *   D  double-stop with a grace hammer-on              d    plain double-stop
 *   +  step up    -  step down    =  settle on the nearest chord tone
 *   ^  hammer up  v  pull down    /  slide up   \  slide down, all on the same string
 *   <  drop down to start a climb
 *   i  inner voice between bass and melody; i+ and i- walk it
 *   t  tap high on the string just played; a following v pulls back to the fretted note
 *   o  ringing open string   O  the next open string over   H  natural harmonic
 *   s  a voice that keeps to one string; s+ and s- walk it up and down the neck, s0 starts it low again
 *   p  pull off to that string's open note        ,  strike the last note again
 *   n+ n-  run through the scale across every string     n> n<  skip to the next string down or up
 *   j  jump up to a high chord tone               T  tap the bass string an octave up
 *   a0-a6  a swept triad, low to high (sweep.ts)  P  power chord from the same shape
 *   Q  a wide pair with the string between them muted
 *   L  low shell, bass plus one    X  full-string chop    x  muted strum
 *   .  let it ring           r  rest
 *
 *   b before a token strikes the bass with it: b3 b+ b=     m after a token palm-mutes it: Bm i-m
 */
export type Level = 1 | 2 | 3;
export type Entry = [Level, string];
export interface PatternSet {
  /** The idea. Heard in bars 1 and 3 of every phrase. */
  call: Entry[];
  /** What answers it, in bar 2. */
  reply: Entry[];
  /** How the phrase lands, in bar 4. */
  end: Entry[];
}
/** One bar as two half-bar patterns. */
export type Halves = [string, string];

/** Supporting parts for the second guitar. */
export const PADS: string[] = [
  'S . . . . . . . | . . . . . . . .',
  'S . . . . . . . | r . U . . . . .',
  'r . S . . . . . | . . . . U . . .',
  '0 1 2 3 . . . . | . . . . . . . .',
  'r . . . S . . . | . . . . . . 3 .',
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

export function split(bar: string): Halves {
  const halves = bar.split('|').map((h) => h.trim());
  if (halves.length !== 2) throw new Error(`Pattern "${bar}" needs two halves`);
  return [halves[0], halves[1]];
}

/** How likely each pattern level is at each difficulty, gentle to show-off. */
const LEVEL_WEIGHTS: Record<number, [number, number, number]> = {
  1: [1, 0, 0], 2: [1, 0.8, 0], 3: [0.1, 1.4, 0.3], 4: [0, 0.7, 1.3], 5: [0, 0.12, 1],
};

/** The same idea at half the pace: only what falls on an eighth note survives. */
function thin(bar: string): string {
  return split(bar.replace(/\[(\S+) \S+ \S+ (\S+) \S+ \S+\]/g, '$1 . $2 .'))
    .map((half) => half.split(' ').map((t, i) => (i % 2 || t === 'T' ? '.' : t === 't' ? '+' : t)).join(' ')).join(' | ');
}

/** Swaps the second half for one from another pattern of the same kind. */
function cross(bar: string, entries: Entry[], complexity: number, rng: Rng): string {
  return `${split(bar)[0]} | ${split(choose(entries, complexity, rng))[1]}`;
}

function choose(all: Entry[], complexity: number, rng: Rng, not?: string): string {
  // Gentle riffs draw on slowed-down versions of the medium ideas too, so they still sound like the song.
  const entries: Entry[] = complexity <= 2 ? [...all, ...all.filter(([l]) => l === 2).map(([, p]): Entry => [1, thin(p)])] : all;
  const weights = LEVEL_WEIGHTS[complexity];
  const scored = entries.map(([level, p]) => [p, p === not ? 0 : weights[level - 1]] as const);
  if (scored.some(([, w]) => w > 0)) return rng.weighted(scored);
  const others = entries.filter(([, p]) => p !== not);
  return rng.pick(others.length ? others : entries)[1];
}

const FLIP: Record<string, string> = { '+': '-', '-': '+', '^': 'v', v: '^', 's+': 's-', 's-': 's+' };

/** Turns one melody step around, so a returning idea is not always note for note the same. */
function vary(bar: string, rng: Rng): string {
  const tokens = bar.split(' ');
  const spots = tokens.flatMap((t, i) => (i > 0 && t in FLIP ? [i] : []));
  if (!spots.length) return bar;
  const i = rng.pick(spots);
  tokens[i] = FLIP[tokens[i]];
  return tokens.join(' ');
}

/**
 * Lays a section out as phrases of four bars: say it, answer it, say it again, land.
 * The second phrase says it the same way first, then opens up.
 */
export function layoutSection(set: PatternSet, bars: number, complexity: number, rng: Rng): Halves[] {
  const pick = (part: keyof PatternSet, not?: string) => choose(set[part], complexity, rng, not);
  let call = pick('call');
  if (rng.chance(0.4)) call = cross(call, set.call, complexity, rng);
  if (rng.chance(0.5)) call = vary(call, rng);
  const reply = rng.chance(0.4) ? cross(pick('reply'), set.reply, complexity, rng) : pick('reply');
  const end = pick('end');
  const first = [call, reply, call, end];
  const busier = Math.min(5, complexity + (complexity > 1 ? 1 : 0));
  const again = [call, rng.chance(0.5) ? reply : pick('reply', reply), rng.chance(0.5) ? vary(call, rng) : pick('call', call), choose(set.end, busier, rng, end)];
  return [...first, ...again].slice(0, bars).map(split);
}
