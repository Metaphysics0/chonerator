import { MOODS, type Reroll, type Riff, type RiffParams, VIBE_IDS, generateRiff, rerollBars } from './engine';
import { parseKey } from './engine/theory';

/** Everything needed to rebuild a riff: its settings, then each round of rewritten bars. */
export interface Recipe {
  params: RiffParams;
  rerolls: Reroll[];
}

const MAX_REROLLS = 200;

export function toHash({ params: p, rerolls }: Recipe): string {
  const q = new URLSearchParams({
    song: p.vibe, key: p.key.replace(' ', '-'), bars: String(p.bars), bpm: String(p.tempo),
    level: String(p.complexity), seed: p.seed.toString(36),
  });
  if (p.mood) q.set('mood', p.mood);
  if (p.tuning === 'standard') q.set('tuning', 'standard');
  if (!p.ending) q.set('loop', '1');
  // Bars are packed as a bitmask, e.g. bars 1 and 3 = 0b101.
  if (rerolls.length) {
    q.set('edits', rerolls.map((r) => `${r.seed.toString(36)}.${r.bars.reduce((m, b) => m | (1 << b), 0).toString(36)}${r.guitars === 'second' ? '.2' : ''}`).join('_'));
  }
  return q.toString();
}

/** Returns null for anything that isn't a complete, valid link. */
export function fromHash(hash: string): Recipe | null {
  const q = new URLSearchParams(hash.replace(/^#/, ''));
  const vibe = VIBE_IDS.find((v) => v === q.get('song'));
  const mood = q.has('mood') ? MOODS.find((m) => m === q.get('mood')) : null;
  const tuning = q.has('tuning') ? (['standard'] as const).find((t) => t === q.get('tuning')) : 'song';
  const bars = ([4, 8, 16] as const).find((b) => String(b) === q.get('bars'));
  const whole = (text: string | null, lo: number, hi: number, radix = 10) => {
    const n = text && /^[0-9a-z]+$/.test(text) ? parseInt(text, radix) : NaN;
    return n >= lo && n <= hi ? n : null;
  };
  const tempo = whole(q.get('bpm'), 40, 220);
  const complexity = whole(q.get('level'), 1, 5);
  const seed = whole(q.get('seed'), 0, 2 ** 32 - 1, 36);
  let key: string;
  try {
    key = parseKey((q.get('key') ?? '').replace('-', ' ')).name;
  } catch {
    return null;
  }
  if (!vibe || mood === undefined || !tuning || !bars || tempo === null || complexity === null || seed === null) return null;

  const rerolls: Reroll[] = [];
  for (const part of (q.get('edits') ?? '').split('_').filter(Boolean).slice(0, MAX_REROLLS)) {
    const [s, m, g] = part.split('.');
    const editSeed = whole(s, 0, 2 ** 32 - 1, 36);
    const mask = whole(m, 1, 2 ** 16 - 1, 36);
    if (editSeed === null || mask === null) return null;
    rerolls.push({ seed: editSeed, bars: [...Array(bars).keys()].filter((b) => mask & (1 << b)), guitars: g === '2' ? 'second' : 'both' });
  }
  return { params: { vibe, mood, tuning, bars, tempo, complexity, seed, key, ending: q.get('loop') !== '1' }, rerolls };
}

export const cook = ({ params, rerolls }: Recipe): Riff => rerolls.reduce(rerollBars, generateRiff(params));
