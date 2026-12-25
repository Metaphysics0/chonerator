import { type Rng } from './rng';
import { type Chord, QUALITIES, mod12 } from './theory';
import { type Tuning } from './tunings';

export const MAX_FRET = 22;

export interface Pos {
  string: number;
  fret: number;
}
export interface Voicing {
  /** Low to high. */
  notes: Pos[];
  lo: number;
  hi: number;
  score: number;
}

/** Which chord shapes a part uses. Staying on one or two string sets is what keeps the hand calm. */
export interface Shape {
  /** String sets, low to high, e.g. [6, 5, 4, 3]. */
  strings: readonly (readonly number[])[];
  /** Lowest note: the root, the root or fifth, or whichever chord tone sits best. */
  bass: 'root' | 'fifth' | 'any';
  /** Frets the hand can hover around; one is picked per section. */
  center: readonly number[];
  /** Prefer ringing open strings. */
  open?: boolean;
  /** Allow tight intervals down low, for palm-muted riffs. */
  low?: boolean;
}

export const pitchOf = (p: Pos, tuning: Tuning) => tuning[p.string] + p.fret;

/** Fingers needed, letting the index finger barre the lowest fret. Infinity if it can't be held. */
export function fingersFor(notes: Pos[]): number {
  const fretted = notes.filter((n) => n.fret > 0);
  if (!fretted.length) return 0;
  const lo = Math.min(...fretted.map((n) => n.fret));
  const atLo = fretted.filter((n) => n.fret === lo);
  if (atLo.length === 1) return fretted.length;
  const from = Math.min(...atLo.map((n) => n.string));
  const to = Math.max(...atLo.map((n) => n.string));
  // An open string under the barre would be fretted by it.
  if (notes.some((n) => n.fret === 0 && n.string > from && n.string < to)) return Infinity;
  return fretted.length - atLo.length + 1;
}

export const maxSpan = (lo: number) => (lo >= 7 ? 4 : 3);

export function isPlayableShape(notes: Pos[]): boolean {
  if (new Set(notes.map((n) => n.string)).size !== notes.length) return false;
  const frets = notes.filter((n) => n.fret > 0).map((n) => n.fret);
  if (!frets.length) return true;
  const lo = Math.min(...frets);
  return Math.max(...frets) - lo <= maxSpan(lo) && fingersFor(notes) <= 4;
}

const memo = new Map<string, Voicing[]>();

export function findVoicings(chord: Chord, shape: Shape, center: number, tuning: Tuning): Voicing[] {
  const id = [chord.root, chord.quality, JSON.stringify(shape), center, tuning].join();
  let hit = memo.get(id);
  if (!hit) memo.set(id, (hit = search(chord, shape, center, tuning)));
  return hit;
}

function search(chord: Chord, shape: Shape, center: number, tuning: Tuning): Voicing[] {
  const q = QUALITIES[chord.quality];
  const pc = (i: number) => mod12(chord.root + i);
  const core = q.core.map(pc);
  const allowed = new Set([chord.root, ...core, ...q.extra.map(pc)]);
  const basses = shape.bass === 'root' ? [chord.root] : shape.bass === 'fifth' ? [chord.root, pc(7)].filter((p) => allowed.has(p)) : [...allowed];
  const found: Voicing[] = [];

  for (const set of shape.strings) {
    const build = (i: number, notes: Pos[]) => {
      if (i === set.length) {
        const v = evaluate(notes, chord, shape, center, tuning);
        if (v) found.push(v);
        return;
      }
      for (let fret = 0; fret <= 17; fret++) {
        // Open strings only make sense near the nut, unless the part is built around them.
        if (fret === 0 && !shape.open && center > 5) continue;
        const pos = { string: set[i], fret };
        const at = mod12(pitchOf(pos, tuning));
        if (!(i === 0 ? basses.includes(at) : allowed.has(at))) continue;
        const next = [...notes, pos];
        if (isPlayableShape(next)) build(i + 1, next);
      }
    };
    build(0, []);
  }
  return found.sort((a, b) => b.score - a.score).slice(0, 36);
}

function evaluate(notes: Pos[], chord: Chord, shape: Shape, center: number, tuning: Tuning): Voicing | null {
  const pitches = notes.map((n) => pitchOf(n, tuning));
  if (new Set(pitches).size !== pitches.length) return null;
  if (!shape.open) for (let i = 1; i < pitches.length; i++) if (pitches[i] < pitches[i - 1]) return null;
  const frets = notes.filter((n) => n.fret > 0).map((n) => n.fret);
  if (!frets.length) return null;
  const lo = Math.min(...frets);
  const hi = Math.max(...frets);

  const { core } = QUALITIES[chord.quality];
  const heard = new Set(pitches.map((p) => mod12(p - chord.root)));
  if (!heard.has(core[0]) || !heard.has(core[1])) return null; // no third or seventh, no chord
  if (shape.bass === 'fifth' && !heard.has(0)) return null; // a fifth in the bass only makes sense under its root
  let score = core[2] === undefined || heard.has(core[2]) ? 1.2 : 0;

  const sorted = [...pitches].sort((a, b) => a - b);
  for (let i = 1; i < sorted.length; i++) {
    const gap = sorted[i] - sorted[i - 1];
    if (sorted[i - 1] < 50 && gap < 5 && !shape.low) score -= 3; // close intervals turn to mud down low
    if (gap > 14) score -= 1.5;
    if (gap === 1) score += sorted[i - 1] >= 55 ? 0.4 : -4; // the m9 cluster rings beautifully up high
  }
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      const gap = sorted[j] - sorted[i];
      if (gap === 13 && chord.quality !== '7b9') score -= 6;
      if (gap % 12 === 0) score -= 1.2; // doubled tones waste a finger
    }
  }
  const top = mod12(sorted[sorted.length - 1] - chord.root);
  score += ({ 2: 1.6, 7: 1, 3: 0.8, 4: 0.8, 10: 0.6, 11: 0.8, 9: 0.8, 6: 0.8, 5: 0.6 } as Record<number, number>)[top] ?? -0.8;
  score -= (hi - lo) * 0.35 + Math.max(0, fingersFor(notes) - 3) * 0.4;
  score += notes.filter((n) => n.fret === 0).length * (shape.open ? 0.9 : -0.3);
  score -= Math.abs((lo + hi) / 2 - center) * 0.35;
  return { notes, lo, hi, score };
}

/** Picks one voicing per chord so the hand moves little and the top line sings. */
export function voiceLead(chords: Chord[], shape: Shape, center: number, tuning: Tuning, rng: Rng, avoid?: Voicing[]): Voicing[] {
  // The same chord name always gets the same candidates and jitter, so repeats stay consistent.
  const cache = new Map<string, Voicing[]>();
  const layers = chords.map((c, i) => {
    let options = cache.get(c.name);
    if (!options) {
      options = findVoicings(c, shape, center, tuning).map((v) => ({ ...v, score: v.score + rng.next() * 2 }));
      if (!options.length) throw new Error(`No playable voicing for ${c.name}`);
      cache.set(c.name, options);
    }
    return avoid ? options.map((v) => ({ ...v, score: v.score - clash(v, avoid[i], tuning) })) : options;
  });

  let best = layers[0].map((v) => ({ total: v.score, path: [v] }));
  for (let i = 1; i < layers.length; i++) {
    best = layers[i].map((v) => {
      let top = { total: -Infinity, path: [] as Voicing[] };
      for (const prev of best) {
        const total = prev.total + v.score - moveCost(prev.path[prev.path.length - 1], v, tuning);
        if (total > top.total) top = { total, path: prev.path };
      }
      return { total: top.total, path: [...top.path, v] };
    });
  }
  return best.reduce((a, b) => (b.total > a.total ? b : a)).path;
}

function moveCost(a: Voicing, b: Voicing, tuning: Tuning): number {
  const top = (v: Voicing) => pitchOf(v.notes[v.notes.length - 1], tuning);
  const step = Math.abs(top(a) - top(b));
  const line = step === 0 ? 0.2 : step <= 2 ? -0.9 : step <= 4 ? 0.2 : (step - 3) * 0.55;
  const strings = a.notes.length === b.notes.length && a.notes.every((n, i) => n.string === b.notes[i].string) ? 0 : 0.7;
  const shift = Math.abs(a.lo - b.lo);
  return shift * 0.35 + Math.max(0, shift - 4) * 1.2 + line + strings;
}

/** Penalty for two guitars rubbing in minor 2nds/9ths or sitting on the same notes. */
function clash(v: Voicing, other: Voicing, tuning: Tuning): number {
  let cost = 0;
  for (const a of v.notes) {
    for (const b of other.notes) {
      const gap = Math.abs(pitchOf(a, tuning) - pitchOf(b, tuning));
      if (gap === 0) cost += 0.8;
      if (gap === 1 || gap === 13) cost += 1.5;
    }
  }
  return cost;
}
