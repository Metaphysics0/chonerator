import { mkdirSync, writeFileSync } from 'node:fs';
import { VIBE_IDS, generateRiff, vibeOf } from '../src/lib/engine';
import { toGuitarPro } from '../src/lib/export/files';
import { SONGS } from '../src/lib/labels';

// One 16-bar riff per song.
mkdirSync('demos', { recursive: true });
VIBE_IDS.forEach((vibe, i) => {
  const riff = generateRiff({ vibe, bars: 16, ending: true, complexity: 3 + (i % 2), seed: 201 + i });
  const file = `demos/${String(i + 1).padStart(2, '0')} ${SONGS[vibe].name}.gp`;
  writeFileSync(file, toGuitarPro(riff));
  console.log(`${file}  in the style of ${vibeOf(vibe).song}, ${riff.key.name} ${riff.params.tempo}bpm`);
});
