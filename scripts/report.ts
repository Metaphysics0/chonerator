// Prints how playable and clean each song's riffs are: lower is better, except the score.
import { TUNINGS, VIBE_IDS, generateRiff } from '../src/lib/engine';
import { critique } from '../src/lib/engine/critic';

for (const vibe of VIBE_IDS) {
  const cells = [1, 2, 3, 4, 5].map((complexity) => {
    const reports = Array.from({ length: 12 }, (_, seed) => {
      const r = generateRiff({ vibe, complexity, seed: seed + 1, bars: seed % 2 ? 16 : 8 });
      return { bars: r.guitars[0].bars.length, ...critique(r.guitars, r.chords, r.params.tempo, TUNINGS[r.tuning].open) };
    });
    const mean = (f: (r: (typeof reports)[0]) => number) => (reports.reduce((a, r) => a + f(r), 0) / reports.length).toFixed(2);
    return `${mean((r) => r.awkward / r.bars)} ${mean((r) => r.leaps)} ${mean((r) => r.rub / r.bars)} ${mean((r) => r.score)}`;
  });
  console.log(vibe.padEnd(12), cells.join(' | '));
}
