import { type Bar, type ChordSlot, type GuitarPart, HALF, QUARTER, STEP } from './types';
import { soundOf } from './realize';
import { type Tuning } from './tunings';
import { MAX_FRET, type Pos, isPlayableShape } from './voicings';

export interface Report {
  /** Hard failures: a riff with any of these is never returned. */
  errors: string[];
  /** Fast jumps along the neck, weighted by how rushed they are. */
  awkward: number;
  /** How often the melody leaps further than it can sing. */
  leaps: number;
  /** Minor 2nds/9ths between the guitars, weighted by how long they last. */
  rub: number;
  /** Distinct pitches in the first guitar's top line. */
  variety: number;
  score: number;
}

export function critique(guitars: GuitarPart[], chords: ChordSlot[], tempo: number, tuning: Tuning): Report {
  const errors: string[] = [];
  let awkward = 0;
  for (const g of guitars) {
    errors.push(...barErrors(g));
    awkward += jumps(g.bars, tempo);
  }
  const bars = guitars[0].bars.length;
  const rub = guitars[1] ? friction(guitars[0].bars, guitars[1].bars, chords, tuning) / bars : 0;
  const tops = guitars[0].bars.flatMap((b) => b.filter((e) => e.notes.length && e.role !== 'dead').map((e) => Math.max(...e.notes.map((n) => soundOf(n, tuning)))));
  const variety = new Set(tops).size;
  const repeats = tops.filter((p, i) => i > 1 && p === tops[i - 1] && p === tops[i - 2]).length / Math.max(1, tops.length);
  const leaps = guitars.reduce((a, g) => a + leapiness(g.bars, tuning), 0) / bars;
  const score = -(awkward / bars) * 1.5 - leaps * 1.2 - rub * 2 + Math.min(variety, 12) * 0.15 - repeats * 6 - errors.length * 100;
  return { errors, awkward, leaps, rub, variety, score };
}

function barErrors(g: GuitarPart): string[] {
  const errors: string[] = [];
  g.bars.forEach((bar, b) => {
    const where = `${g.name} bar ${b + 1}`;
    let at = 0;
    for (const e of bar) {
      if (e.at !== at || e.dur <= 0) errors.push(`${where}: gap or overlap at ${at}`);
      at = e.at + e.dur;
      if (e.notes.length > 1 && !e.notes[0].dead && !e.notes[0].harmonic && !isPlayableShape(e.notes)) errors.push(`${where}: unplayable shape`);
      if (e.notes.some((n) => !(n.fret >= 0 && n.fret <= MAX_FRET))) errors.push(`${where}: off the fretboard`);
    }
    if (at !== HALF * 2) errors.push(`${where}: ${at} ticks long`);
  });
  return errors;
}

function jumps(bars: Bar[], tempo: number): number {
  let cost = 0;
  let last: { notes: Pos[]; dur: number } | null = null;
  for (const e of bars.flat()) {
    // Harmonics and taps are the picking hand's reach, not a shift of the fretting hand.
    if (!e.notes.length || e.notes[0].dead || e.notes[0].harmonic || e.notes[0].tap) {
      if (last) last.dur += e.dur;
      continue;
    }
    const fretted = e.notes.filter((n) => n.fret > 0);
    if (fretted.length && last) {
      const span = Math.max(
        Math.max(...fretted.map((n) => n.fret)) - Math.min(...last.notes.map((n) => n.fret)),
        Math.max(...last.notes.map((n) => n.fret)) - Math.min(...fretted.map((n) => n.fret)),
      );
      const seconds = (last.dur / QUARTER) * (60 / tempo);
      if (span > 5) cost += ((span - 5) * 0.12) / Math.max(0.08, seconds);
    }
    if (fretted.length) last = { notes: fretted, dur: e.dur };
    else if (last) last.dur += e.dur;
  }
  return cost;
}

/** Melody notes that land more than a sixth from the one before. */
function leapiness(bars: Bar[], tuning: Tuning): number {
  let last: number | null = null;
  let total = 0;
  for (const e of bars.flat()) {
    if (e.role !== 'melody' || !e.notes.length) {
      if (e.role === 'rest') last = null;
      continue;
    }
    const pitch = Math.max(...e.notes.map((n) => soundOf(n, tuning)));
    if (last !== null && !e.notes[0].tap) total += Math.max(0, Math.abs(pitch - last) - 9) * 0.25;
    last = e.notes[0].tap ? null : pitch;
  }
  return total;
}

interface Sounding {
  from: number;
  to: number;
  pitch: number;
}

function sounding(bars: Bar[], chords: ChordSlot[], tuning: Tuning): Sounding[] {
  const changes = chords.map((c) => (c.bar * 2 + c.half) * HALF);
  const out: Sounding[] = [];
  const open = new Map<number, Sounding>();
  bars.forEach((bar, b) => {
    for (const e of bar) {
      const from = b * HALF * 2 + e.at;
      for (const n of e.notes) {
        const old = open.get(n.string);
        if (old) old.to = Math.min(old.to, from);
        if (n.dead) continue;
        const nextChange = changes.find((c) => c > from) ?? bars.length * HALF * 2;
        const s = { from, to: n.ring ? nextChange : from + e.dur, pitch: soundOf(n, tuning) };
        out.push(s);
        open.set(n.string, s);
      }
    }
  });
  return out;
}

function friction(a: Bar[], b: Bar[], chords: ChordSlot[], tuning: Tuning): number {
  let total = 0;
  const [xs, ys] = [sounding(a, chords, tuning), sounding(b, chords, tuning)];
  for (const x of xs) {
    for (const y of ys) {
      const gap = Math.abs(x.pitch - y.pitch);
      const overlap = Math.min(x.to, y.to) - Math.max(x.from, y.from);
      if ((gap === 1 || gap === 13) && overlap > STEP) total += overlap / QUARTER;
    }
  }
  return total;
}
