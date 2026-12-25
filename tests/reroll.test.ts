import { describe, expect, test } from 'bun:test';
import { type Riff, rerollBars } from '../src/lib/engine';
import { toAlphaTex } from '../src/lib/export/alphatex';
import { errorsIn, sweep } from './sweep';

describe('rerolling bars', () => {
  const body = (r: Riff, guitar: number, bar: number) =>
    JSON.stringify(r.guitars[guitar].bars[bar].map((e) => ({ ...e, notes: e.notes.map(({ to, ...n }) => n) })));

  test('changes the chosen bars, keeps the rest, and stays playable', () => {
    for (const r of sweep) {
      const bars = [1, 3];
      const next = rerollBars(r, { seed: 9, bars, guitars: 'both' });
      expect(errorsIn(next)).toEqual([]);
      expect(next.chords).toEqual(r.chords);
      r.guitars[0].bars.forEach((_, b) => {
        if (bars.includes(b)) return;
        expect(body(next, 0, b)).toBe(body(r, 0, b));
        expect(body(next, 1, b)).toBe(body(r, 1, b));
      });
      expect(bars.some((b) => body(next, 0, b) !== body(r, 0, b))).toBe(true);
      for (const g of next.guitars) g.bars.flat().forEach((e, i, all) => e.notes.filter((n) => n.to).forEach((n) => {
        const target = all[i + 1]?.notes.find((x) => x.string === n.string);
        expect(target && target.fret !== n.fret).toBe(true);
      }));
    }
  });

  test('can rewrite only the second guitar, and replays exactly', () => {
    for (const r of sweep.slice(0, 30)) {
      const edit = { seed: 5, bars: [0, 1, 2, 3], guitars: 'second' } as const;
      const next = rerollBars(r, { ...edit, bars: [...edit.bars] });
      expect(next.guitars[0].bars.map((_, b) => body(next, 0, b))).toEqual(r.guitars[0].bars.map((_, b) => body(r, 0, b)));
      expect(toAlphaTex(rerollBars(r, { ...edit, bars: [...edit.bars] }))).toBe(toAlphaTex(next));
    }
  });
});
