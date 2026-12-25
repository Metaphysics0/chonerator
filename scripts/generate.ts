// bun riff --song otterslide --key "E major" --difficulty 4 --count 5
import { mkdirSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { MOODS, type Mood, type RiffParams, VIBE_IDS, type VibeId, generateRiff } from '../src/lib/engine';
import { toGuitarPro, toMidi } from '../src/lib/export/files';
import { textTab } from './tab';

const { values: v } = parseArgs({
  options: {
    song: { type: 'string' }, key: { type: 'string' }, mood: { type: 'string' }, seed: { type: 'string' },
    bars: { type: 'string', default: '16' }, tempo: { type: 'string' }, difficulty: { type: 'string' }, standard: { type: 'boolean', default: false },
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
  vibe: oneOf<VibeId>('song', v.song, VIBE_IDS),
  mood: oneOf<Mood>('mood', v.mood, MOODS),
  bars: Number(oneOf('bars', v.bars, ['4', '8', '16'])) as RiffParams['bars'],
  key: v.key, tempo: number(v.tempo), complexity: number(v.difficulty), tuning: v.standard ? 'standard' : 'song', ending: !v.loop,
};

mkdirSync(v.out, { recursive: true });
for (let i = 0; i < Number(v.count); i++) {
  const seed = v.seed === undefined ? undefined : Number(v.seed) + i;
  const riff = generateRiff({ ...base, seed });
  const p = riff.params;
  const file = `${v.out}/${riff.title} - ${riff.key.name} ${p.vibe} ${p.seed}`;
  writeFileSync(`${file}.gp`, toGuitarPro(riff));
  if (v.midi) writeFileSync(`${file}.mid`, toMidi(riff));
  if (v.tab) console.log(textTab(riff));
  console.log(`${file}.gp  (${p.tempo} bpm, difficulty ${p.complexity})`);
}
