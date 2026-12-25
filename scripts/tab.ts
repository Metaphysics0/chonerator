import { type Riff, STEP, TUNINGS } from '../src/lib/engine';
/** Plain-text tab, for reading riffs in a terminal. */
export function textTab(riff: Riff): string {
  const out = [`${riff.title} | ${riff.key.name} ${riff.params.tempo}bpm ${riff.params.vibe} c${riff.params.complexity} seed ${riff.params.seed} score ${riff.score.toFixed(2)}`];
  for (let b = 0; b < riff.guitars[0].bars.length; b++) {
    out.push(`bar ${b + 1}: ${riff.chords.filter((c) => c.bar === b).map((c) => c.chord.name).join('  ')}`);
    for (const g of riff.guitars) {
      const strings = TUNINGS[riff.tuning].open.length - 1;
      const rows = Array<string>(strings).fill('');
      for (const e of g.bars[b]) {
        const w = Math.max(3, Math.round((e.dur / STEP) * 3));
        for (let s = 0; s < strings; s++) {
          const n = e.notes.find((x) => x.string === s + 1);
          const gr = e.grace?.find((x) => x.string === s + 1);
          const cell = n ? (gr ? `${gr.fret}${gr.to === 'slide' ? '/' : 'h'}` : '') + (n.dead ? 'x' : n.fret) + (n.to === 'hammer' ? 'h' : n.to ? '/' : '') + (n.vibrato ? "~" : "") + (n.harmonic ? "*" : "") + (n.tap ? "t" : "") + (n.muted ? "m" : "") : '';
          rows[s] += cell.padEnd(w, '-');
        }
      }
      rows.forEach((r, s) => out.push(`${'eBGDAEB'[s]}|${r}|`));
      out.push('');
    }
  }
  return out.join('\n');
}
