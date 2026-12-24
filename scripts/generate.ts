// bun riff --style neo-soul --key "F# minor" --mood dreamy --complexity 4 --count 5
import { mkdirSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { MOODS, STYLES, type Mood, type RiffParams, type Style, generateRiff } from '../src/lib/engine';
import { toGuitarPro, toMidi } from '../src/lib/export/files';
import { textTab } from './tab';

const { values: v } = parseArgs({
  options: {
    style: { type: 'string' }, key: { type: 'string' }, mood: { type: 'string' }, seed: { type: 'string' },
    bars: { type: 'string', default: '16' }, tempo: { type: 'string' }, complexity: { type: 'string' },
    count: { type: 'string', default: '1' }, out: { type: 'string', default: 'out' },
    loop: { type: 'boolean', default: false }, midi: { type: 'boolean', default: false }, tab: { type: 'boolean', default: false },
  },
});

function oneOf<T extends string>(name: string, value: string | undefined, options: readonly T[]): T | undefined {
  if (value === undefined || options.includes(value as T)) return value as T | undefined;
  console.error(`--${name} must be one of: ${options.join(', ')}`);
  process.exit(1);
}
const number = (x?: string) => (x === undefined ? undefined : Number(x));

const base: Partial<RiffParams> = {
  style: oneOf<Style>('style', v.style, STYLES),
  mood: oneOf<Mood>('mood', v.mood, MOODS),
  bars: Number(oneOf('bars', v.bars, ['4', '8', '16'])) as RiffParams['bars'],
  key: v.key, tempo: number(v.tempo), complexity: number(v.complexity), ending: !v.loop,
};

mkdirSync(v.out, { recursive: true });
for (let i = 0; i < Number(v.count); i++) {
  const seed = v.seed === undefined ? undefined : Number(v.seed) + i;
  const riff = generateRiff({ ...base, seed });
  const p = riff.params;
  const file = `${v.out}/${riff.title} - ${riff.key.name} ${p.style} ${p.seed}`;
  writeFileSync(`${file}.gp`, toGuitarPro(riff));
  if (v.midi) writeFileSync(`${file}.mid`, toMidi(riff));
  if (v.tab) console.log(textTab(riff));
  console.log(`${file}.gp  (${p.mood}, ${p.tempo} bpm, complexity ${p.complexity})`);
}
