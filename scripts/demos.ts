import { mkdirSync, writeFileSync } from 'node:fs';
import { type RiffParams, generateRiff } from '../src/lib/engine';
import { toGuitarPro } from '../src/lib/export/files';

const DEMOS: Partial<RiffParams>[] = [
  { style: 'chord-melody', mood: 'dreamy', key: 'E major', complexity: 3, seed: 101 },
  { style: 'chord-melody', mood: 'melancholic', key: 'F# minor', complexity: 5, seed: 102 },
  { style: 'interlock', mood: 'bright', key: 'B major', complexity: 3, seed: 103 },
  { style: 'cascade', mood: 'dreamy', key: 'C# minor', complexity: 4, seed: 104 },
  { style: 'neo-soul', mood: 'warm', key: 'Db major', complexity: 3, seed: 105 },
  { style: 'neo-soul', mood: 'nocturnal', key: 'B minor', complexity: 4, seed: 106 },
  { style: 'lofi', mood: 'warm', key: 'A major', complexity: 2, seed: 107 },
  { style: 'lofi', mood: 'melancholic', key: 'E minor', complexity: 3, seed: 108 },
  { style: 'post-hardcore', mood: 'restless', key: 'B major', complexity: 3, seed: 109 },
  { style: 'post-hardcore', mood: 'nocturnal', key: 'E minor', complexity: 4, seed: 110 },
  { style: 'post-hardcore', mood: 'dreamy', key: 'E major', complexity: 5, seed: 111 },
  { style: 'post-hardcore', mood: 'melancholic', key: 'C# minor', complexity: 2, seed: 112 },
];

mkdirSync('demos', { recursive: true });
DEMOS.forEach((d, i) => {
  const riff = generateRiff({ bars: 16, ending: true, ...d });
  const file = `demos/${String(i + 1).padStart(2, '0')} ${d.style} - ${d.mood} - ${d.key}.gp`;
  writeFileSync(file, toGuitarPro(riff));
  console.log(`${file}  "${riff.title}" ${riff.params.tempo}bpm  ${riff.chords.slice(0, 5).map((c) => c.chord.name).join(' ')}`);
});
