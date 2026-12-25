import { type Rng } from './rng';
import { type Chord, type Key, type Quality, QUALITIES, makeChord, mod12, relativeMajor } from './theory';

export const MOODS = ['dreamy', 'warm', 'melancholic', 'bright', 'nocturnal', 'restless'] as const;
export type Mood = (typeof MOODS)[number];

/** A chord and how many half bars it lasts. */
export interface ChordSpan {
  chord: Chord;
  halves: number;
}

/** Chord as semitones above the relative major, its quality, and half bars (two if left out). */
export type Step = [root: number, quality: Quality, halves?: number];
/** Four bars of chords. */
export type Loop = Step[];
interface Template {
  moods: Mood[];
  mode: 'major' | 'minor' | 'either';
  steps: [Step, Step, Step, Step];
}

/** Four-bar loops, one chord per bar, written relative to the relative major. */
const TEMPLATES: Template[] = [
  { moods: ['dreamy', 'bright'], mode: 'either', steps: [[5, 'maj9'], [7, '69'], [4, 'm7'], [9, 'm9']] },
  { moods: ['dreamy', 'warm'], mode: 'major', steps: [[5, 'maj9'], [4, 'm7'], [2, 'm9'], [0, 'maj9']] },
  { moods: ['dreamy', 'melancholic'], mode: 'major', steps: [[0, 'maj9'], [4, 'm7'], [5, 'maj9'], [5, 'm69']] },
  { moods: ['dreamy', 'nocturnal'], mode: 'either', steps: [[5, 'maj7#11'], [4, 'm11'], [9, 'm9'], [2, 'm9']] },
  { moods: ['warm'], mode: 'major', steps: [[2, 'm9'], [7, '13'], [0, 'maj9'], [9, 'm9']] },
  { moods: ['warm', 'bright'], mode: 'major', steps: [[0, 'maj9'], [9, 'm9'], [2, 'm9'], [7, '9sus']] },
  { moods: ['warm'], mode: 'major', steps: [[0, 'maj9'], [0, '9'], [5, 'maj9'], [5, 'm69']] },
  { moods: ['warm', 'nocturnal'], mode: 'minor', steps: [[9, 'm9'], [2, 'm9'], [5, 'maj9'], [4, '7#9']] },
  { moods: ['melancholic', 'warm'], mode: 'either', steps: [[5, 'maj9'], [4, '7b9'], [9, 'm9'], [7, 'm9']] },
  { moods: ['melancholic'], mode: 'minor', steps: [[9, 'm9'], [5, 'maj9'], [0, 'maj9'], [4, '7b9']] },
  { moods: ['melancholic', 'dreamy'], mode: 'minor', steps: [[2, 'm9'], [4, 'm7'], [9, 'm9'], [9, 'm11']] },
  { moods: ['melancholic', 'nocturnal'], mode: 'minor', steps: [[9, 'm9'], [7, '69'], [5, 'maj9'], [4, 'm7']] },
  { moods: ['bright'], mode: 'major', steps: [[5, 'maj9'], [0, 'maj9'], [7, '69'], [9, 'm9']] },
  { moods: ['bright', 'dreamy'], mode: 'major', steps: [[0, 'maj9'], [2, 'm9'], [5, '69'], [7, '9sus']] },
  { moods: ['bright', 'warm'], mode: 'minor', steps: [[9, 'm9'], [2, '9'], [5, 'maj9'], [7, '69']] },
  { moods: ['nocturnal'], mode: 'minor', steps: [[9, 'm9'], [8, 'maj7#11'], [7, 'm9'], [5, 'maj9']] },
  { moods: ['nocturnal'], mode: 'major', steps: [[2, 'm9'], [1, 'maj9'], [0, 'maj9'], [9, 'm9']] },
  { moods: ['restless'], mode: 'either', steps: [[9, 'm9'], [5, 'maj9'], [0, 'maj9'], [7, '69']] },
  { moods: ['restless'], mode: 'either', steps: [[5, 'maj9'], [7, '69'], [9, 'm9'], [0, 'maj9']] },
  { moods: ['restless'], mode: 'either', steps: [[2, 'm9'], [5, 'maj9'], [9, 'm9'], [4, 'm7']] },
  { moods: ['restless'], mode: 'minor', steps: [[9, 'm9'], [7, 'm9'], [5, 'maj7#11'], [4, '7#9']] },
  { moods: ['restless'], mode: 'major', steps: [[5, 'maj9'], [9, 'm9'], [4, 'm11'], [7, '9sus']] },
];

export function progression(bars: number, key: Key, loops: Loop[], mood: Mood | null, colour: number, rng: Rng): ChordSpan[] {
  const home = relativeMajor(key);
  const fits = (t: Template) => t.mode === 'either' || t.mode === key.mode;
  const pool = TEMPLATES.filter((t) => mood !== null && t.moods.includes(mood) && fits(t));
  // Left alone, a song moves the way it usually does; a mood swaps in chords with that feeling.
  const steps: Loop = mood ? rng.pick(pool.length ? pool : TEMPLATES.filter(fits)).steps : rng.pick(loops);
  const loop = steps.map(([d, q, halves = 2]) => ({ chord: makeChord(home + d, q, key), halves }));

  const out: ChordSpan[] = [];
  if (loop.length !== 4) {
    for (let bar = 0; bar < bars; bar += 4) out.push(...loop);
    return out;
  }
  for (let bar = 0; bar < bars; bar++) {
    const { chord } = loop[bar % 4];
    const next = loop[(bar + 1) % 4].chord;
    // Passing chords belong at phrase ends, so the loop itself stays recognisable.
    const phraseEnd = bar % 4 === 3;
    const p = phraseEnd && colour > 0 ? 0.1 + colour * 0.4 : 0;
    const passing = rng.chance(p) ? approach(chord, next, key, rng) : null;
    if (passing) out.push({ chord, halves: 1 }, { chord: passing, halves: 1 });
    else out.push({ chord, halves: 2 });
  }
  return out;
}

/** A half-bar chord that pulls into `next`. */
function approach(from: Chord, next: Chord, key: Key, rng: Rng): Chord | null {
  const minorTarget = (QUALITIES[next.quality].core as readonly number[]).includes(3);
  const options: [Chord, number][] = [
    [makeChord(next.root + 1, '9', key), 1], // tritone substitute
    [makeChord(next.root + 7, minorTarget ? '7b9' : '9sus', key), 1.4],
  ];
  if (minorTarget) options.push([makeChord(next.root + 1, 'm9', key), 1.2]); // chromatic slide
  else options.push([makeChord(next.root + 1, 'maj9', key), 0.8]);
  const usable = options.filter(([c]) => mod12(c.root) !== from.root);
  return usable.length ? rng.weighted(usable) : null;
}
