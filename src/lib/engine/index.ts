import { critique } from './critic';
import { type ChordSpan, MOODS, type Mood, progression } from './harmony';
import { harmonize, writeLead } from './lead';
import { PADS, type Texture, layoutSection } from './patterns';
import { type HalfPlan, realize } from './realize';
import { Rng } from './rng';
import { type Chord, type Key, makeChord, parseKey } from './theory';
import {
  type Bar, type ChordSlot, type GuitarPart, HALF, type Reroll, type Riff, type RiffParams, STYLES, type Second, type SectionPlan, type Style,
} from './types';
import { type Voicing, voiceLead } from './voicings';

export * from './types';
export { MOODS, type Mood };

interface StyleSpec {
  a: Texture;
  aSecond: [Second, number][];
  b: Texture;
  bSecond: [Second, number][];
  swing: boolean;
  tempo: [number, number];
  /** General MIDI guitar: 27 clean, 29 overdriven. */
  program: number;
  /** Chance of opening with the B texture instead. */
  swap?: number;
}

const STYLE_SPECS: Record<Style, StyleSpec> = {
  'chord-melody': { a: 'chordMelody', aSecond: [['pad', 2], ['harmony', 1]], b: 'legato', bSecond: [['lead', 1]], swing: false, tempo: [78, 98], program: 27 },
  interlock: { a: 'cell', aSecond: [['mirror', 1]], b: 'cascade', bSecond: [['harmony', 1], ['lead', 1]], swing: false, tempo: [98, 116], program: 27 },
  cascade: { a: 'cascade', aSecond: [['harmony', 2], ['pad', 1]], b: 'spread', bSecond: [['lead', 1]], swing: false, tempo: [88, 110], program: 27 },
  'neo-soul': { a: 'groove', aSecond: [['lead', 2], ['pad', 1]], b: 'chordMelody', bSecond: [['harmony', 1], ['pad', 1]], swing: false, tempo: [80, 96], program: 27 },
  lofi: { a: 'spread', aSecond: [['lead', 2], ['pad', 1]], b: 'chordMelody', bSecond: [['lead', 1], ['pad', 1]], swing: true, tempo: [72, 86], program: 27 },
  'post-hardcore': {
    a: 'drive', aSecond: [['parallel', 2], ['harmony', 1.5], ['lead', 0.5]], b: 'stabs', bSecond: [['lead', 3], ['parallel', 1]],
    swing: false, tempo: [112, 136], program: 29, swap: 0.35,
  },
};

const KEYS = ['E major', 'B major', 'A major', 'D major', 'Db major', 'Ab major', 'C# minor', 'F# minor', 'G# minor', 'B minor', 'F minor', 'E minor'];
const ADJECTIVES = ['Paper', 'Velvet', 'Amber', 'Quiet', 'Glass', 'Slow', 'Violet', 'Hollow', 'Salt', 'Golden', 'Pale', 'Sleepy', 'Coral', 'Silver'];
const NOUNS = ['Lanterns', 'Tide', 'Orchard', 'Balcony', 'Rain', 'Satellite', 'Garden', 'Postcard', 'Harbour', 'Moth', 'Window', 'Avenue', 'Koi', 'Static'];

const CANDIDATES = 24;

/** Generates a riff. The same parameters and seed always give the same result. */
export function generateRiff(input: Partial<RiffParams> = {}): Riff {
  const seed = input.seed ?? randomSeed();
  // Choices left open come from their own generator, so passing them back in explicitly changes nothing.
  const open = new Rng(seed ^ 0x5bd1e995);
  const [anyStyle, anyMood, anyKey] = [open.pick(STYLES), open.pick(MOODS), open.pick(KEYS)];
  const style = input.style ?? anyStyle;
  const spec = STYLE_SPECS[style];
  const rng = new Rng(seed);
  const tempo = rng.int(...spec.tempo);
  const params: RiffParams = {
    seed,
    style,
    mood: input.mood ?? anyMood,
    key: input.key ?? anyKey,
    bars: input.bars ?? 8,
    tempo: input.tempo ?? tempo,
    complexity: Math.max(1, Math.min(5, Math.round(input.complexity ?? 3))),
    ending: input.ending ?? false,
  };
  const key = parseKey(params.key);
  const title = `${rng.pick(ADJECTIVES)} ${rng.pick(NOUNS)}`;

  // Write several takes and keep the one that plays and sounds cleanest.
  let best: Riff | null = null;
  for (let i = 0; i < CANDIDATES; i++) {
    const take = compose(params, key, title, spec, rng.fork());
    if (!best || take.score > best.score) best = take;
  }
  return best!;
}

export const randomSeed = () => Math.floor(Math.random() * 2 ** 31);
export const tempoRange = (style: Style) => STYLE_SPECS[style].tempo;

function compose(params: RiffParams, key: Key, title: string, spec: StyleSpec, rng: Rng): Riff {
  const guitars: GuitarPart[] = [
    { name: 'Guitar 1', bars: [], voicings: [] },
    { name: 'Guitar 2', bars: [], voicings: [] },
  ];
  const chords: ChordSlot[] = [];
  const sections: SectionPlan[] = [];
  const swapped = spec.swap !== undefined && rng.chance(spec.swap);
  const [a, b] = swapped ? [spec.b, spec.a] : [spec.a, spec.b];
  const parts = params.bars === 16
    ? [{ name: 'A', bars: 8, texture: a, second: rng.weighted(rolesFor(spec, a)) }, { name: 'B', bars: 8, texture: b, second: rng.weighted(rolesFor(spec, b)) }]
    : [{ name: 'A', bars: params.bars, texture: a, second: rng.weighted(rolesFor(spec, a)) }];

  for (const part of parts) {
    const start = guitars[0].bars.length;
    const spans = progression(part.bars, key, params.mood, params.complexity / 5, rng);
    const { plan, first, second } = writeSection({ ...part, bar: start }, spans, key, params, spec, rng);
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
    const v1 = voiceLead([home], { rooted: true, center: guitars[0].voicings.at(-1)!.lo + 1 }, rng)[0];
    const v2 = voiceLead([home], { rooted: false, center: guitars[1].voicings.at(-1)!.lo + 1 }, rng, [v1])[0];
    endingBar = guitars[0].bars.length;
    chords.push({ bar: endingBar, half: 0, halves: 2, chord: home });
    const last = (voicing: Voicing, pattern: string) =>
      realize([{ pattern, chord: home, voicing, fresh: true }, { pattern: '. . . . . . . .', chord: home, voicing, fresh: false }], key, rng);
    guitars[0].bars.push(...last(v1, 'B 1 2 3 . . . .'));
    guitars[1].bars.push(...last(v2, 'r . S . . . . .'));
    guitars[0].voicings.push(v1);
    guitars[1].voicings.push(v2);
  }

  const { score } = critique(guitars, chords, params.tempo);
  return { params, title, key, swing: spec.swing, program: spec.program, chords, sections, endingBar, guitars, rerolls: [], score };
}

const rolesFor = (spec: StyleSpec, texture: Texture) => (texture === spec.a ? spec.aSecond : spec.bSecond);

type PartSpec = Pick<SectionPlan, 'bar' | 'bars' | 'name' | 'texture' | 'second'>;

function writeSection(part: PartSpec, spans: ChordSpan[], key: Key, params: RiffParams, spec: StyleSpec, rng: Rng) {
  const names = spans.map((s) => s.chord);
  const center = rng.pick([4, 5, 6, 7, 9]);
  const v1 = voiceLead(names, { rooted: true, center }, rng);
  const average = v1.reduce((a, v) => a + v.lo, 0) / v1.length;
  const minNotes = part.second === 'mirror' || part.second === 'parallel' ? 4 : 3;
  const v2 = voiceLead(names, { rooted: false, center: average <= 6 ? 10 : 5, minNotes }, rng, v1);
  const layout = layoutSection(part.texture, part.bars, params.complexity, spec.swing, rng);
  const plan: SectionPlan = { ...part, layout, padShape: [], spans, voicings: [v1, v2] };
  const first = realize(halfPlans(plan, layout, 0), key, rng);
  plan.padShape = rng.pick(PADS);
  return { plan, first, second: writeSecond(plan, first, key, params, spec, rng) };
}

/** Which chord each half bar belongs to, and whether it starts there. */
const owners = (plan: SectionPlan) =>
  plan.spans.flatMap((s, i) => Array.from({ length: s.halves }, (_, k) => ({ i, fresh: k === 0 })));

function halfPlans(plan: SectionPlan, layout: string[][], guitar: 0 | 1): HalfPlan[] {
  return owners(plan).map(({ i, fresh }, h) => ({
    pattern: layout[Math.floor(h / 2)][h % 2], chord: plan.spans[i].chord, voicing: plan.voicings[guitar][i], fresh,
  }));
}

function writeSecond(plan: SectionPlan, first: Bar[], key: Key, params: RiffParams, spec: StyleSpec, rng: Rng): Bar[] {
  const owner = owners(plan);
  const chordAt = (bar: number, tick: number): Chord => plan.spans[owner[bar * 2 + (tick >= HALF ? 1 : 0)].i].chord;
  const pad = () => realize(halfPlans(plan, plan.layout.map(() => plan.padShape), 1), key, rng);
  return {
    mirror: () => realize(halfPlans(plan, plan.layout.map((bar) => bar.map(mirror)), 1), key, rng),
    parallel: () => realize(halfPlans(plan, plan.layout, 1), key, rng),
    harmony: () => harmonize(first, pad(), chordAt, key, rng),
    pad,
    lead: () => writeLead(chordAt, plan.bars, key, params.complexity, spec.swing, rng, params.style === 'post-hardcore'),
  }[plan.second]();
}

const REROLL_CANDIDATES = 16;

/** Rewrites the chosen bars over the same chords. Every other bar comes back exactly as it was. */
export function rerollBars(riff: Riff, reroll: Reroll): Riff {
  const spec = STYLE_SPECS[riff.params.style];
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
      const plan: SectionPlan = { ...old, padShape: take.pick(PADS) };
      const splice = (guitar: 0 | 1, written: Bar[]) => local.forEach((b) => (bars[guitar][old.bar + b] = written[b]));
      if (reroll.guitars === 'both') {
        const fresh = layoutSection(plan.texture, plan.bars, riff.params.complexity, spec.swing, take);
        plan.layout = old.layout.map((pair, b) => (local.includes(b) ? fresh[b] : pair));
        splice(0, realize(halfPlans(plan, plan.layout, 0), riff.key, take));
      } else {
        // Shadowing parts need full voicings; otherwise the second guitar is free to change its role.
        const full = plan.voicings[1].every((v) => v.notes.length >= 4);
        plan.second = take.weighted(rolesFor(spec, plan.texture).filter(([role]) => full || (role !== 'mirror' && role !== 'parallel')));
      }
      const first = bars[0].slice(old.bar, old.bar + old.bars);
      splice(1, writeSecond(plan, first, riff.key, riff.params, spec, take));
      return plan;
    });
    const guitars = riff.guitars.map((g, n) => ({ ...g, bars: mendLinks(bars[n]) }));
    const target = reroll.guitars === 'both' ? 0 : 1;
    const same = [...chosen].filter((b) => JSON.stringify(guitars[target].bars[b]) === JSON.stringify(riff.guitars[target].bars[b])).length;
    const score = critique(guitars, riff.chords, riff.params.tempo).score - same * 5;
    if (!best || score > best.score) best = { score, guitars, sections };
  }
  return { ...done, ...best! };
}

/** Drops hammer-ons and slides that no longer lead anywhere because the next bar changed. */
function mendLinks(bars: Bar[]): Bar[] {
  return bars.map((bar, b) => {
    const last = bar[bar.length - 1];
    const next = bars[b + 1]?.[0];
    const leads = (n: { string: number; fret: number }) => next?.notes.some((x) => x.string === n.string && x.fret !== n.fret && !x.dead);
    if (!last?.notes.some((n) => n.to && !leads(n))) return bar;
    const notes = last.notes.map((n) => (n.to && !leads(n) ? { ...n, to: undefined } : n));
    return [...bar.slice(0, -1), { ...last, notes }];
  });
}

/** Same rhythm, opposite direction: the interlocking two-guitar trick. */
function mirror(pattern: string): string {
  const flip: Record<string, string> = { B: '3', '1': '2', '2': '1', '3': 'B', '+': '-', '-': '+', '<': '+', '^': 'v', v: '^' };
  return pattern.split(/(\s+|[[\]])/).map((t) => flip[t] ?? t).join('');
}
