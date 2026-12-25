import { type Chord, type Key, QUALITIES, inKey, mod12 } from './theory';
import { type Tuning } from './tunings';
import { MAX_FRET, type Pos } from './voicings';

/**
 * A two-octave triad, one note per string, starting low: root and third on the first string,
 * then fifth, root, third, fifth, and last the key's next note up, to slide off.
 */
export function sweepShape(chord: Chord, key: Key, tuning: Tuning, near: number): Pos[] {
  const core: readonly number[] = QUALITIES[chord.quality].core;
  const third = [3, 4, 5].find((i) => core.includes(i))!;
  const fifth = chord.quality === 'm7b5' ? 6 : 7;
  const neighbour = [1, 2].find((i) => inKey(chord.root + fifth + i, key)) ?? 2;
  const climb = [0, third, fifth, 12, 12 + third, 12 + fifth, 12 + fifth + neighbour];
  const lowest = tuning.length - 1;

  let best: { cost: number; notes: Pos[] } | null = null;
  // Starting a string or two higher keeps the hand in place, at the cost of some depth.
  for (let start = lowest; start >= Math.max(5, lowest - 2); start--) {
    for (let root = 1; root <= 17; root++) {
      if (mod12(tuning[start] + root) !== chord.root) continue;
      const strings = [start, start, start - 1, start - 2, start - 3, start - 4, start - 4];
      const notes = climb.map((up, i) => ({ string: strings[i], fret: tuning[start] + root + up - tuning[strings[i]] }));
      const frets = notes.map((n) => n.fret);
      const lo = Math.min(...frets);
      if (lo < 1 || Math.max(...frets) > MAX_FRET || Math.max(...frets) - lo > 6) continue;
      const cost = Math.abs(lo - near) + (lowest - start) * 5;
      if (!best || cost < best.cost) best = { cost, notes };
    }
  }
  return best!.notes;
}
