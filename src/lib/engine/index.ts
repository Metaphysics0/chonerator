import { critique } from './critic';
import { type ChordSpan, MOODS, type Mood, progression } from './harmony';
import { harmonize, writeLead } from './lead';
import { type Halves, PADS, layoutSection, split } from './patterns';
import { type HalfPlan, type Touch, mendLinks, realize } from './realize';
import { Rng } from './rng';
import { type Chord, type Key, makeChord, parseKey } from './theory';
import { TUNINGS, type Tuning, type TuningName } from './tunings';
import { type Bar, type ChordSlot, type GuitarPart, HALF, type Reroll, type Riff, type RiffParams, type Second, type SectionPlan } from './types';
import { type Part, VIBE_IDS, type VibeId, vibeOf } from './vibes';
import { type Shape, type Voicing, voiceLead } from './voicings';

export * from './types';
export { MOODS, type Mood, TUNINGS, VIBE_IDS, type VibeId, vibeOf };

const ADJECTIVES = ['Paper', 'Velvet', 'Amber', 'Quiet', 'Glass', 'Slow', 'Violet', 'Hollow', 'Salt', 'Golden', 'Pale', 'Sleepy', 'Coral', 'Silver'];
const NOUNS = ['Lanterns', 'Tide', 'Orchard', 'Balcony', 'Rain', 'Satellite', 'Garden', 'Postcard', 'Harbour', 'Moth', 'Window', 'Avenue', 'Koi', 'Static'];

const CANDIDATES = 24;

/** Everything about a riff that the writing functions share. */
interface Setting {
  params: RiffParams;
  key: Key;
  tuning: Tuning;
}

/** Generates a riff. The same parameters and seed always give the same result. */
export function generateRiff(input: Partial<RiffParams> = {}): Riff {
  const seed = input.seed ?? randomSeed();
  // Choices left open come from their own generator, so passing them back in explicitly changes nothing.
  const open = new Rng(seed ^ 0x5bd1e995);
  const anyVibe = open.pick(VIBE_IDS);
  const keyRoll = open.next();
  const vibe = input.vibe ?? anyVibe;
  const spec = vibeOf(vibe);
  const rng = new Rng(seed);
  const tempo = rng.int(...spec.tempo);
  const params: RiffParams = {
    seed,
    vibe,
    mood: input.mood ?? null,
    key: input.key ?? spec.keys[Math.floor(keyRoll * spec.keys.length)],
    bars: input.bars ?? 8,
    tempo: input.tempo ?? tempo,
    complexity: Math.max(1, Math.min(5, Math.round(input.complexity ?? 3))),
    ending: input.ending ?? false,
    tuning: input.tuning ?? 'song',
  };
  const tuning: TuningName = params.tuning === 'standard' ? 'standard' : spec.tuning;
  const setting = { params, key: parseKey(params.key), tuning: TUNINGS[tuning].open };
  const title = `${rng.pick(ADJECTIVES)} ${rng.pick(NOUNS)}`;

  // Write several takes and keep the one that plays and sounds cleanest.
  let best: Omit<Riff, 'params' | 'key' | 'title' | 'tuning' | 'program' | 'rerolls'> | null = null;
  for (let i = 0; i < CANDIDATES; i++) {
    const take = compose(setting, rng.fork());
    if (!best || take.score > best.score) best = take;
  }
  return { params, title, key: setting.key, tuning, program: spec.program, rerolls: [], ...best! };
}

export const randomSeed = () => Math.floor(Math.random() * 2 ** 31);

function compose(setting: Setting, rng: Rng) {
  const { params, key, tuning } = setting;
  const vibe = vibeOf(params.vibe);
  const guitars: GuitarPart[] = [
    { name: 'Guitar 1', bars: [], voicings: [] },
    { name: 'Guitar 2', bars: [], voicings: [] },
  ];
  const chords: ChordSlot[] = [];
  const sections: SectionPlan[] = [];
  const parts = params.bars === 16 ? [{ part: 'a', bars: 8 }, { part: 'b', bars: 8 }] as const : [{ part: 'a', bars: params.bars }] as const;

  for (const { part, bars } of parts) {
    const start = guitars[0].bars.length;
    const spans = progression(bars, key, vibe.loops, params.mood, vibe.passing ? params.complexity / 5 : 0, rng);
    const { plan, first, second } = writeSection(setting, part, start, bars, spans, rng);
    sections.push(plan);
    guitars[0].bars.push(...first);
    guitars[1].bars.push(...second);
    guitars[0].voicings.push(...plan.voicings[0]);
    guitars[1].voicings.push(...plan.voicings[1]);
    let half = start * 2;
    for (const s of spans) {
      chords.push({ bar: Math.floor(half / 2), half: (half % 2) as 0 | 1, halves: s.halves, chord: s.chord });
      half += s.halves;
    }
  }

  let endingBar: number | null = null;
  if (params.ending) {
    const home = makeChord(key.tonic, key.mode === 'major' ? 'maj9' : 'm9', key);
    const { shape, shape2 } = vibe[sections[sections.length - 1].part];
    const v1 = voiceLead([home], { ...shape, bass: 'root' }, guitars[0].voicings.at(-1)!.lo + 1, tuning, rng)[0];
    const v2 = voiceLead([home], shape2, guitars[1].voicings.at(-1)!.lo + 1, tuning, rng, [v1])[0];
    endingBar = guitars[0].bars.length;
    chords.push({ bar: endingBar, half: 0, halves: 2, chord: home });
    const last = (voicing: Voicing, pattern: string) =>
      realize([{ pattern, chord: home, voicing, fresh: true }, { pattern: '. . . . . . . .', chord: home, voicing, fresh: false }], key, tuning, {}, rng);
    guitars[0].bars.push(...last(v1, 'B 1 2 3 . . . .'));
    guitars[1].bars.push(...last(v2, 'r . S . . . . .'));
    guitars[0].voicings.push(v1);
    guitars[1].voicings.push(v2);
  }

  const { score } = critique(guitars, chords, params.tempo, tuning);
  return { chords, sections, endingBar, guitars, score };
}

function writeSection(setting: Setting, id: 'a' | 'b', bar: number, bars: number, spans: ChordSpan[], rng: Rng) {
  const { params, key, tuning } = setting;
  const part: Part = vibeOf(params.vibe)[id];
  const names = spans.map((s) => s.chord);
  const v1 = voiceLead(names, part.shape, rng.pick(part.shape.center), tuning, rng);
  const v2 = voiceLead(names, part.shape2, rng.pick(part.shape2.center), tuning, rng, v1);
  const layout = layoutSection(part.play, bars, params.complexity, rng);
  const second = rng.weighted(part.second);
  const plan: SectionPlan = { bar, bars, name: id.toUpperCase(), part: id, second, layout, under: underneath(part, second, rng), spans, voicings: [v1, v2] };
  const first = realize(halfPlans(plan, layout, 0, part.free), key, tuning, touchOf(part, part.shape), rng);
  return { plan, first, second: writeSecond(setting, plan, first, rng) };
}

const touchOf = (part: Part, { open }: Shape): Touch => ({ open, line: part.line });

const underneath = (part: Part, second: Second, rng: Rng): Halves => split(rng.pick(second === 'comp' && part.comp ? part.comp : PADS));

/** Which chord each half bar belongs to, and whether it starts there. */
const owners = (plan: SectionPlan) =>
  plan.spans.flatMap((s, i) => Array.from({ length: s.halves }, (_, k) => ({ i, fresh: k === 0 })));

function halfPlans(plan: SectionPlan, layout: Halves[], guitar: 0 | 1, free = false): HalfPlan[] {
  return owners(plan).map(({ i, fresh }, h) => ({
    pattern: layout[Math.floor(h / 2)][h % 2], chord: plan.spans[i].chord, voicing: plan.voicings[guitar][i], fresh, free,
  }));
}

function writeSecond({ params, key, tuning }: Setting, plan: SectionPlan, first: Bar[], rng: Rng): Bar[] {
  const part: Part = vibeOf(params.vibe)[plan.part];
  const owner = owners(plan);
  const chordAt = (bar: number, tick: number): Chord => plan.spans[owner[bar * 2 + (tick >= HALF ? 1 : 0)].i].chord;
  const play = (layout: Halves[]) => realize(halfPlans(plan, layout, 1), key, tuning, touchOf(part, part.shape2), rng);
  const under = () => play(plan.layout.map(() => plan.under));
  return {
    mirror: () => play(plan.layout.map(([a, b]) => [mirror(a), mirror(b)])),
    parallel: () => play(plan.layout),
    harmony: () => harmonize(first, under(), chordAt, key, tuning, rng),
    pad: under,
    comp: under,
    lead: () => writeLead(chordAt, plan.bars, key, params.complexity, part.lead ?? 'sing', tuning, rng),
  }[plan.second]();
}

const REROLL_CANDIDATES = 16;

/** Rewrites the chosen bars over the same chords. Every other bar comes back exactly as it was. */
export function rerollBars(riff: Riff, reroll: Reroll): Riff {
  const vibe = vibeOf(riff.params.vibe);
  const setting = { params: riff.params, key: riff.key, tuning: TUNINGS[riff.tuning].open };
  const rng = new Rng(reroll.seed);
  const chosen = new Set(reroll.bars.filter((b) => b >= 0 && b !== riff.endingBar && b < riff.guitars[0].bars.length));
  const done = { ...riff, rerolls: [...riff.rerolls, reroll] };
  if (!chosen.size) return done;

  let best: { score: number; guitars: GuitarPart[]; sections: SectionPlan[] } | null = null;
  for (let i = 0; i < REROLL_CANDIDATES; i++) {
    const take = rng.fork();
    const bars = riff.guitars.map((g) => [...g.bars]);
    const sections = riff.sections.map((old) => {
      const local = Array.from({ length: old.bars }, (_, b) => b).filter((b) => chosen.has(old.bar + b));
      if (!local.length) return old;
      const part: Part = vibe[old.part];
      const plan: SectionPlan = { ...old };
      const splice = (guitar: 0 | 1, written: Bar[]) => local.forEach((b) => (bars[guitar][old.bar + b] = written[b]));
      if (reroll.guitars === 'both') {
        const fresh = layoutSection(part.play, plan.bars, riff.params.complexity, take);
        plan.layout = old.layout.map((pair, b) => (local.includes(b) ? fresh[b] : pair));
        splice(0, realize(halfPlans(plan, plan.layout, 0, part.free), riff.key, setting.tuning, touchOf(part, part.shape), take));
      } else {
        plan.second = take.weighted(part.second);
      }
      plan.under = underneath(part, plan.second, take);
      const first = bars[0].slice(old.bar, old.bar + old.bars);
      splice(1, writeSecond(setting, plan, first, take));
      return plan;
    });
    const guitars = riff.guitars.map((g, n) => ({ ...g, bars: mendLinks(bars[n]) }));
    const target = reroll.guitars === 'both' ? 0 : 1;
    const same = [...chosen].filter((b) => JSON.stringify(guitars[target].bars[b]) === JSON.stringify(riff.guitars[target].bars[b])).length;
    const score = critique(guitars, riff.chords, riff.params.tempo, setting.tuning).score - same * 5;
    if (!best || score > best.score) best = { score, guitars, sections };
  }
  return { ...done, ...best! };
}

/** Same rhythm, opposite direction: the interlocking two-guitar trick. */
function mirror(pattern: string): string {
  const flip: Record<string, string> = { B: '3', '1': '2', '2': '1', '3': 'B', '+': '-', '-': '+', '<': '+', '^': 'v', v: '^', '/': '\\', '\\': '/', b3: 'b1' };
  return pattern.split(/(\s+|[[\]])/).map((t) => flip[t] ?? t).join('');
}
