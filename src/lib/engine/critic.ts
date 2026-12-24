import { type Bar, type ChordSlot, type GuitarPart, HALF, QUARTER, STEP } from './types';
import { MAX_FRET, type Pos, isPlayableShape, pitchOf } from './voicings';

export interface Report {
  /** Hard failures: a riff with any of these is never returned. */
  errors: string[];
  /** Fast jumps along the neck, weighted by how rushed they are. */
  awkward: number;
  /** Minor 2nds/9ths between the guitars, weighted by how long they last. */
  rub: number;
  /** Distinct pitches in the first guitar's top line. */
  variety: number;
  score: number;
}

export function critique(guitars: GuitarPart[], chords: ChordSlot[], tempo: number): Report {
  const errors: string[] = [];
  let awkward = 0;
  for (const g of guitars) {
    errors.push(...barErrors(g));
    awkward += jumps(g.bars, tempo);
  }
  const bars = guitars[0].bars.length;
  const rub = guitars[1] ? friction(guitars[0].bars, guitars[1].bars, chords) / bars : 0;
  const tops = guitars[0].bars.flatMap((b) => b.filter((e) => e.notes.length && e.role !== 'dead').map((e) => Math.max(...e.notes.map((n) => pitchOf(n)))));
  const variety = new Set(tops).size;
  const repeats = tops.filter((p, i) => i > 1 && p === tops[i - 1] && p === tops[i - 2]).length / Math.max(1, tops.length);
  const score = -(awkward / bars) * 1.5 - rub * 2 + Math.min(variety, 12) * 0.15 - repeats * 6 - errors.length * 100;
  return { errors, awkward, rub, variety, score };
}

function barErrors(g: GuitarPart): string[] {
  const errors: string[] = [];
  g.bars.forEach((bar, b) => {
    const where = `${g.name} bar ${b + 1}`;
    let at = 0;
    for (const e of bar) {
      if (e.at !== at || e.dur <= 0) errors.push(`${where}: gap or overlap at ${at}`);
      at = e.at + e.dur;
      if (e.notes.length > 1 && !e.notes[0].dead && !isPlayableShape(e.notes)) errors.push(`${where}: unplayable shape`);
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
    if (!e.notes.length || e.notes[0].dead) {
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

interface Sounding {
  from: number;
  to: number;
  pitch: number;
}

function sounding(bars: Bar[], chords: ChordSlot[]): Sounding[] {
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
        const s = { from, to: n.ring ? nextChange : from + e.dur, pitch: pitchOf(n) };
        out.push(s);
        open.set(n.string, s);
      }
    }
  });
  return out;
}

function friction(a: Bar[], b: Bar[], chords: ChordSlot[]): number {
  let total = 0;
  const [xs, ys] = [sounding(a, chords), sounding(b, chords)];
  for (const x of xs) {
    for (const y of ys) {
      const gap = Math.abs(x.pitch - y.pitch);
      const overlap = Math.min(x.to, y.to) - Math.max(x.from, y.from);
      if ((gap === 1 || gap === 13) && overlap > STEP) total += overlap / QUARTER;
    }
  }
  return total;
}
