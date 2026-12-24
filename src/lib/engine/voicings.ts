import { type Rng } from './rng';
import { type Chord, QUALITIES, mod12 } from './theory';

/** Open-string MIDI pitches by string number, 1 = high E. Index 0 is unused. */
export const STANDARD_TUNING = [0, 64, 59, 55, 50, 45, 40];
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

export const pitchOf = (p: Pos, tuning = STANDARD_TUNING) => tuning[p.string] + p.fret;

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

interface SearchOptions {
  /** Rooted voicings start on strings 6-5; rootless ones on 4-3 for the second guitar. */
  rooted: boolean;
  /** Fret the hand should hover around. */
  center: number;
  minNotes?: number;
}

const memo = new Map<string, Voicing[]>();

export function findVoicings(chord: Chord, opts: SearchOptions): Voicing[] {
  const id = [chord.root, chord.quality, opts.rooted, opts.center, opts.minNotes].join();
  let hit = memo.get(id);
  if (!hit) memo.set(id, (hit = searchVoicings(chord, opts)));
  return hit;
}

function searchVoicings(chord: Chord, opts: SearchOptions): Voicing[] {
  const q = QUALITIES[chord.quality];
  const core = q.core.map((i) => mod12(chord.root + i));
  const extra = q.extra.map((i) => mod12(chord.root + i));
  const allowed = new Set(opts.rooted ? [chord.root, ...core, ...extra] : [...core, ...extra]);
  const found: Voicing[] = [];

  const search = (string: number, notes: Pos[], added = true) => {
    if (added && notes.length >= (opts.minNotes ?? (opts.rooted ? 4 : 3))) {
      const pcs = new Set(notes.map((n) => mod12(pitchOf(n))));
      if (core.every((pc) => pcs.has(pc)) && notes[notes.length - 1].string <= 2) {
        const v = evaluate(notes, chord, opts);
        if (v) found.push(v);
      }
    }
    if (string < 1 || notes.length === 5) return;
    search(string - 1, notes, false);
    const fretted = notes.filter((n) => n.fret > 0).map((n) => n.fret);
    const from = fretted.length ? Math.max(1, Math.max(...fretted) - 4) : 1;
    const to = fretted.length ? Math.min(...fretted) + 4 : 16;
    const options = [...Array(to - from + 1).keys()].map((i) => from + i);
    if (!fretted.length || Math.min(...fretted) <= 4) options.push(0);
    for (const fret of options) {
      const pos = { string, fret };
      if (!allowed.has(mod12(pitchOf(pos)))) continue;
      const next = [...notes, pos];
      if (isPlayableShape(next)) search(string - 1, next);
    }
  };

  for (const bass of opts.rooted ? [6, 5] : [4, 3]) {
    for (let fret = 0; fret <= 14; fret++) {
      const pc = mod12(STANDARD_TUNING[bass] + fret);
      if (opts.rooted ? pc === chord.root : allowed.has(pc)) search(bass - 1, [{ string: bass, fret }]);
    }
  }
  return found.sort((a, b) => b.score - a.score).slice(0, 40);
}

function evaluate(notes: Pos[], chord: Chord, opts: SearchOptions): Voicing | null {
  const pitches = notes.map((n) => pitchOf(n));
  for (let i = 1; i < pitches.length; i++) if (pitches[i] <= pitches[i - 1]) return null;
  const frets = notes.filter((n) => n.fret > 0).map((n) => n.fret);
  if (!frets.length) return null;
  const lo = Math.min(...frets);
  const hi = Math.max(...frets);
  let score = 0;

  for (let i = 1; i < pitches.length; i++) {
    const gap = pitches[i] - pitches[i - 1];
    if (pitches[i - 1] < 50 && gap < 5) score -= 4; // close intervals turn to mud down low
    if (gap > 12) score -= 1.5;
    if (gap === 1) score += pitches[i - 1] >= 55 ? 0.4 : -4; // the m9 cluster rings beautifully up high
  }
  for (let i = 0; i < pitches.length; i++) {
    for (let j = i + 1; j < pitches.length; j++) {
      const gap = pitches[j] - pitches[i];
      if (gap === 13 && chord.quality !== '7b9') score -= 6;
      if (gap % 12 === 0) score -= 1.5; // doubled tones waste a finger
    }
  }
  if (opts.rooted) {
    const third = pitches.some((p) => [15, 16].includes(p - pitches[0]));
    if (third) score += 1.5; // third on top of the octave: the open, "10th" sound
    const spread = pitches[pitches.length - 1] - pitches[0];
    if (spread >= 19 && spread <= 29) score += 1;
  }
  const top = mod12(pitches[pitches.length - 1] - chord.root);
  score += ({ 2: 1.6, 7: 1, 3: 0.8, 4: 0.8, 10: 0.6, 11: 0.8, 9: 0.8, 6: 0.8, 5: 0.6 } as Record<number, number>)[top] ?? -0.8;
  score -= (hi - lo) * 0.35 + Math.max(0, fingersFor(notes) - 3) * 0.4;
  score -= notes.filter((n) => n.fret === 0).length * 0.3;
  score -= Math.abs((lo + hi) / 2 - opts.center) * 0.3;
  return { notes, lo, hi, score };
}

/** Picks one voicing per chord so the hand moves little and the top line sings. */
export function voiceLead(chords: Chord[], opts: SearchOptions, rng: Rng, avoid?: Voicing[]): Voicing[] {
  // The same chord name always gets the same candidates and jitter, so repeats stay consistent.
  const cache = new Map<string, Voicing[]>();
  const layers = chords.map((c, i) => {
    let options = cache.get(c.name);
    if (!options) {
      options = findVoicings(c, opts).map((v) => ({ ...v, score: v.score + rng.next() * 2.2 }));
      if (!options.length) throw new Error(`No playable voicing for ${c.name}`);
      cache.set(c.name, options);
    }
    if (!avoid) return options;
    return options.map((v) => ({ ...v, score: v.score - clash(v, avoid[i]) }));
  });

  let best = layers[0].map((v) => ({ total: v.score, path: [v] }));
  for (let i = 1; i < layers.length; i++) {
    best = layers[i].map((v) => {
      let top = { total: -Infinity, path: [] as Voicing[] };
      for (const prev of best) {
        const total = prev.total + v.score - moveCost(prev.path[prev.path.length - 1], v);
        if (total > top.total) top = { total, path: prev.path };
      }
      return { total: top.total, path: [...top.path, v] };
    });
  }
  return best.reduce((a, b) => (b.total > a.total ? b : a)).path;
}

const topPitch = (v: Voicing) => pitchOf(v.notes[v.notes.length - 1]);

function moveCost(a: Voicing, b: Voicing): number {
  const step = Math.abs(topPitch(a) - topPitch(b));
  const line = step === 0 ? 0.3 : step <= 2 ? -0.8 : step <= 5 ? 0.2 : (step - 4) * 0.4;
  return Math.abs(a.lo - b.lo) * 0.3 + Math.max(0, Math.abs(a.lo - b.lo) - 5) + line;
}

/** Penalty for two guitars rubbing in minor 2nds/9ths or sitting on the same notes. */
function clash(v: Voicing, other: Voicing): number {
  let cost = 0;
  for (const a of v.notes) {
    for (const b of other.notes) {
      const gap = Math.abs(pitchOf(a) - pitchOf(b));
      if (gap === 0) cost += 0.8;
      if (gap === 1 || gap === 13) cost += 1.5;
    }
  }
  return cost;
}
