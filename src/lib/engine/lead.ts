import { type Rng } from './rng';
import { type Chord, type Key, melodyScale, mod12, relativeMajor } from './theory';
import { type Bar, BAR, QUARTER, type RiffEvent, STEP } from './types';
import { type Tuning } from './tunings';
import { soundOf } from './realize';
import { MAX_FRET, type Pos } from './voicings';

/** One bar per string: n = note, = repeat the last note, . = hold, r = rest, [ ] = sextuplet. */
const CALLS: [number, string][] = [
  [1, 'n . . . . . n . n . . . . . . .'],
  [1, 'r . . . n . n . n . . . . . . .'],
  [1, 'n . . . . . . . r . n . n . . .'],
  [2, 'n . . n . . n . n . . . r . n .'],
  [2, 'r . n n n . n . . . n . n . . .'],
  [2, 'n . n n . n . n . . . . r . n n'],
  [3, 'r . n n n n . n . n . n n . . .'],
  [3, 'n . . n n n . n . . n n n . n n'],
];
const RUNS: [number, string][] = [
  [1, 'n . . . n . n . n . . . . . . .'],
  [2, 'n . . . . . . . n . n n n . n n'],
  [2, 'n . n n n n n n n . . . . . r .'],
  [3, 'n . . . n n n n [nnnnnn] n . . .'],
  [3, 'n . . . . . . . n n n n [nnnnnn]'],
  [3, 'n . n n [nnnnnn] n . . . r . n n'],
];

/** Post-hardcore leads: repeated notes sliding between positions, and fast legato bursts. */
const DRIVE_CALLS: [number, string][] = [
  [1, 'n . . . n . . . n . n . . . . .'],
  [2, 'n = = = n = = = n = = = n = = ='],
  [2, 'n . n n n . n . n n n . n . . .'],
  [2, 'r . n n n n n . n . . . n . n .'],
  [3, 'n = = = n = = = n n n n n . n n'],
  [3, 'n n n n n . n n n n n . n n n n'],
];
const DRIVE_RUNS: [number, string][] = [
  [1, 'n . . . n . n . n . . . . . . .'],
  [2, 'n = = = n = = = n . . . . . n n'],
  [2, 'n n n n n n n n n . . . n . n .'],
  [3, 'n n n n [nnnnnn] n = = = n = = ='],
  [3, 'n . n n n n n n n n n n [nnnnnn]'],
];

/** Fast legato lines that spill down the neck and settle. */
const RUN_CALLS: [number, string][] = [
  [1, 'n . . . n . . . n . n . n . . .'],
  [2, 'r . . . n n n n n . . . n . n .'],
  [2, 'n . n n n n n n n . . . . . . .'],
  [3, 'n n n n n n n n n n n n n . . .'],
  [3, 'r . n n n n n n n n n n [nnnnnn]'],
];
const RUN_ENDS: [number, string][] = [
  [1, 'n . . . n . n . n . . . . . . .'],
  [2, 'n n n n n n n n n . . . . . . .'],
  [3, 'n n n n [nnnnnn] n . . . n n n n'],
];
export type LeadStyle = 'sing' | 'drive' | 'run';
const LEADS: Record<LeadStyle, { calls: [number, string][]; ends: [number, string][] }> = {
  sing: { calls: CALLS, ends: RUNS },
  drive: { calls: DRIVE_CALLS, ends: DRIVE_RUNS },
  run: { calls: RUN_CALLS, ends: RUN_ENDS },
};

export interface Onset {
  at: number;
  dur: number;
  rest?: boolean;
  repeat?: boolean;
}

export function parseRhythm(text: string): Onset[] {
  const out: Onset[] = [];
  let at = 0;
  let unit = STEP;
  for (const c of text.replace(/\s/g, '')) {
    if (c === '[') unit = 160;
    else if (c === ']') unit = STEP;
    else {
      if (c === '.') out[out.length - 1].dur += unit;
      else out.push({ at, dur: unit, ...(c === 'r' && { rest: true }), ...(c === '=' && { repeat: true }) });
      at += unit;
    }
  }
  if (at !== BAR) throw new Error(`Rhythm "${text}" does not fill a bar`);
  return out;
}

export interface Pitched extends Onset {
  bar: number;
  pitch: number;
}

/**
 * Writes the melody backwards from its goals: first a chord-tone target for each bar,
 * then a rhythm motif whose notes head for the next bar's target.
 */
export function writeLead(
  chordAt: (bar: number, tick: number) => Chord,
  bars: number, key: Key, complexity: number, style: LeadStyle, tuning: Tuning, rng: Rng,
): Bar[] {
  const level = complexity <= 1 ? 1 : complexity <= 3 ? 2 : 3;
  const usable = (xs: [number, string][]) =>
    xs.filter(([l]) => l <= level && l >= level - 1).map(([, p]) => p);
  const { calls, ends } = LEADS[style];
  const [call, answer] = [rng.pick(usable(calls)), rng.pick(usable(calls))];
  const runs = [rng.pick(usable(ends)), rng.pick(usable(ends))];
  const contours = [0, 1].map(() => [0, ...Array.from({ length: 15 }, () => rng.pick([-1, 0, 0, 1, 1, 2, -2]))]);
  const targets = pickTargets(chordAt, bars, key, rng);
  const home = relativeMajor(key);
  const scale: number[] = [];
  for (let p = 55; p <= 83; p++) if ([0, 2, 4, 5, 7, 9, 11].includes(mod12(p - home))) scale.push(p);
  const indexOf = (p: number) => scale.reduce((best, x, i) => (Math.abs(x - p) < Math.abs(scale[best] - p) ? i : best), 0);

  const line: Pitched[] = [];
  for (let bar = 0; bar < bars; bar++) {
    const slot = bar % 4;
    const rhythm = parseRhythm(slot === 3 ? runs[Math.floor(bar / 4) % 2] : slot === 1 ? answer : call);
    const contour = contours[slot === 1 ? 1 : 0];
    const sounding = rhythm.filter((o) => !o.rest && !o.repeat);
    const from = indexOf(targets[bar]);
    const to = indexOf(targets[(bar + 1) % bars]);
    const arrive = to + (to >= from ? -1 : 1);
    let k = 0;
    let last = -1;
    for (const o of rhythm) {
      if (o.rest) {
        line.push({ ...o, bar, pitch: -1 });
        continue;
      }
      if (o.repeat) {
        line.push({ ...o, bar, pitch: last });
        continue;
      }
      const t = sounding.length > 1 ? k / (sounding.length - 1) : 0;
      const fast = o.dur <= STEP;
      // Short notes run by step toward the target; longer ones follow the motif's shape.
      const wobble = k === 0 || k === sounding.length - 1 ? 0 : fast ? [0, 1, 0, -1][k % 4] : contour[k];
      const index = Math.round(from + (arrive - from) * t) + wobble;
      let pitch = scale[Math.max(0, Math.min(scale.length - 1, index))];
      const fit = melodyScale(chordAt(bar, o.at), key);
      const exposed = o.dur >= STEP * 2 || o.at % QUARTER === 0;
      pitch = nearest(pitch, exposed ? fit.strong : fit.all, last);
      line.push({ ...o, bar, pitch });
      last = pitch;
      k++;
    }
  }
  return fretLine(line, bars, 9, tuning, rng);
}

function pickTargets(chordAt: (bar: number, tick: number) => Chord, bars: number, key: Key, rng: Rng): number[] {
  const arch = rng.pick([[0, 3, 7, 2], [5, 2, 7, 0], [0, 5, 3, 7], [7, 5, 3, 0]]);
  const base = rng.int(66, 71);
  let previous = base;
  return Array.from({ length: bars }, (_, bar) => {
    const chord = chordAt(bar, 0);
    const goal = base + arch[bar % 4] + (bar >= 4 && bar % 8 === 6 ? 3 : 0);
    const { strong } = melodyScale(chord, key);
    let best = { cost: Infinity, pitch: base };
    for (let p = 62; p <= 80; p++) {
      if (!strong.has(mod12(p))) continue;
      const degree = mod12(p - chord.root);
      const colour = ({ 2: 0, 3: 0, 4: 0, 11: 0.5, 10: 0.8, 7: 1, 9: 0.6 } as Record<number, number>)[degree] ?? 2;
      const cost = Math.abs(p - goal) * 0.5 + Math.abs(p - previous) * 0.2 + colour + rng.next();
      if (cost < best.cost) best = { cost, pitch: p };
    }
    return (previous = best.pitch);
  });
}

/** Closest allowed pitch, avoiding an immediate repeat of `last`. */
export function nearest(pitch: number, allowed: Set<number>, last = -1): number {
  for (let d = 0; d <= 6; d++) {
    for (const p of [pitch - d, pitch + d]) if (allowed.has(mod12(p)) && p !== last) return p;
  }
  return pitch;
}

/** Finds the easiest fingering for a single-note line, then adds hammer-ons, slides and vibrato. */
export function fretLine(line: Pitched[], barCount: number, center: number, tuning: Tuning, rng: Rng): Bar[] {
  const bars: Bar[] = Array.from({ length: barCount }, () => []);
  const played = line.filter((n) => !n.rest);
  const path = easiestPath(played, center, tuning);
  let i = 0;
  for (let n = 0; n < line.length; n++) {
    const o = line[n];
    if (o.rest) {
      bars[o.bar].push({ at: o.at, dur: o.dur, notes: [], role: 'rest' });
      continue;
    }
    const here = path[i];
    const next = line[n + 1]?.rest ? undefined : path[i + 1];
    const event: RiffEvent = { at: o.at, dur: o.dur, notes: [{ ...here }], role: 'melody' };
    const gap = next ? Math.abs(next.fret - here.fret) : 0;
    if (o.repeat && next && next.string === here.string && gap >= 1 && gap <= 7) {
      event.notes[0].to = 'slide'; // shift up the neck out of a repeated note
    } else if (next && next.string === here.string && gap >= 1 && gap <= 4 && o.dur <= STEP * 2) {
      if (gap <= 2 && o.dur >= STEP && rng.chance(0.2)) event.notes[0].to = 'slide';
      else if (rng.chance(o.dur < STEP ? 0.9 : 0.6)) event.notes[0].to = 'hammer';
    }
    if (o.dur >= STEP * 3 && rng.chance(0.7)) event.notes[0].vibrato = true;
    bars[o.bar].push(event);
    i++;
  }
  return bars;
}

function easiestPath(notes: Pitched[], center: number, tuning: Tuning): Pos[] {
  if (!notes.length) return [];
  const places = (pitch: number): Pos[] => {
    const all = [1, 2, 3, 4, 5, 6].map((string) => ({ string, fret: pitch - tuning[string] })).filter((p) => p.fret >= 1 && p.fret <= MAX_FRET);
    const upper = all.filter((p) => p.string < 6);
    return upper.length ? upper : all;
  };
  const place = (p: Pos) => Math.abs(p.fret - center) * 0.12 + Math.max(0, p.fret - 17) * 0.5;
  let layer = places(notes[0].pitch).map((p) => ({ cost: place(p), path: [p] }));
  for (let i = 1; i < notes.length; i++) {
    const rush = notes[i - 1].dur <= STEP ? 2 : notes[i - 1].dur <= STEP * 2 ? 1.2 : 0.6;
    layer = places(notes[i].pitch).map((p) => {
      let best = { cost: Infinity, path: [] as Pos[] };
      for (const prev of layer) {
        const q = prev.path[prev.path.length - 1];
        const shift = Math.abs(p.fret - q.fret);
        const strings = Math.abs(p.string - q.string);
        const shifting = notes[i - 1].repeat && !notes[i].repeat;
        const move = shifting ? shift * 0.1 + strings : shift * 0.2 + Math.max(0, shift - 3) * 1.2 + strings * 0.3 + Math.max(0, strings - 1) * 0.6;
        const smooth = strings === 0 && shift >= 1 && shift <= 4 ? -0.25 : 0;
        const cost = prev.cost + (move + smooth) * rush + place(p);
        if (cost < best.cost) best = { cost, path: prev.path };
      }
      return { cost: best.cost, path: [...best.path, p] };
    });
  }
  return layer.reduce((a, b) => (b.cost < a.cost ? b : a)).path;
}

const HIGHEST_HARMONY = 84;

/**
 * Second guitar shadowing the first guitar's melody a third (or more) higher,
 * holding `pad` everywhere the melody isn't moving.
 */
export function harmonize(source: Bar[], pad: Bar[], chordAt: (bar: number, tick: number) => Chord, key: Key, tuning: Tuning, rng: Rng): Bar[] {
  const line: Pitched[] = [];
  source.forEach((bar, b) =>
    bar.forEach((e) => {
      if (e.role !== 'melody' || !e.notes.length) return;
      const top = Math.max(...e.notes.map((n) => soundOf(n, tuning)));
      const { all, strong } = melodyScale(chordAt(b, e.at), key);
      const allowed = e.dur >= STEP * 2 ? strong : all;
      let pitch = top + 3;
      while (!allowed.has(mod12(pitch))) pitch++;
      if (pitch > HIGHEST_HARMONY) {
        pitch = top - 3; // no room above, so harmonize underneath
        while (!allowed.has(mod12(pitch))) pitch--;
      }
      line.push({ at: e.at, dur: e.dur, bar: b, pitch });
    }));
  const sung = fretLine(line, source.length, 10, tuning, rng);
  return source.map((_, b) => {
    const moving = sung[b];
    const covered = (at: number) => moving.some((m) => at >= m.at && at < m.at + m.dur);
    const merged = [...moving, ...pad[b].filter((e) => e.role !== 'rest' && !covered(e.at))].sort((x, y) => x.at - y.at);
    if (!merged.length || merged[0].at > 0) merged.unshift({ at: 0, dur: 0, notes: [], role: 'rest' });
    merged.forEach((e, i) => {
      e.dur = (merged[i + 1]?.at ?? BAR) - e.at;
      const next = merged[i + 1];
      const link = e.notes.find((n) => n.to);
      if (link && !(next?.role === 'melody' && next.notes[0].string === link.string && next.notes[0].fret !== link.fret)) delete link.to;
    });
    return merged;
  });
}
