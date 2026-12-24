// Prints the best voicings per chord quality: bun scripts/voicings.ts [root]
import { QUALITIES, type Quality, makeChord, parseKey, pcName, mod12 } from '../src/lib/engine/theory';
import { findVoicings, pitchOf } from '../src/lib/engine/voicings';
const key = parseKey(process.argv[2] ?? 'A');
for (const q of Object.keys(QUALITIES) as Quality[]) {
  const c = makeChord(key.tonic, q, key);
  for (const rooted of [true, false]) {
    const vs = findVoicings(c, { rooted, center: rooted ? 6 : 9 });
    console.log(c.name.padEnd(9), rooted ? 'rooted  ' : 'rootless', String(vs.length).padStart(3),
      vs.slice(0, 5).map((v) => [6, 5, 4, 3, 2, 1].map((s) => v.notes.find((n) => n.string === s)?.fret ?? 'x').join('-')
        + '(' + v.notes.map((n) => mod12(pitchOf(n) - c.root)).join(' ') + ')').join('  '));
  }
}
