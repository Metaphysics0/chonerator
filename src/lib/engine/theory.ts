export type Mode = 'major' | 'minor';
export interface Key {
  tonic: number;
  mode: Mode;
  name: string;
}

/** `core` tones must all be in a full voicing; `extra` tones may be added. Semitones above the root. */
export const QUALITIES = {
  maj9: { core: [4, 11, 2], extra: [7], symbol: 'maj9' },
  maj7: { core: [4, 11], extra: [7, 2], symbol: 'maj7' },
  '69': { core: [4, 9, 2], extra: [7], symbol: '6/9' },
  'maj7#11': { core: [4, 11, 6], extra: [7, 2], symbol: 'maj7#11' },
  m9: { core: [3, 10, 2], extra: [7], symbol: 'm9' },
  m7: { core: [3, 10], extra: [7, 5], symbol: 'm7' },
  m11: { core: [3, 10, 5], extra: [2, 7], symbol: 'm11' },
  m69: { core: [3, 9, 2], extra: [7], symbol: 'm6/9' },
  '9': { core: [4, 10, 2], extra: [7], symbol: '9' },
  '13': { core: [4, 10, 9], extra: [2], symbol: '13' },
  '9sus': { core: [5, 10, 2], extra: [7], symbol: '9sus4' },
  m7b5: { core: [3, 10, 6], extra: [], symbol: 'm7b5' },
  '7b9': { core: [4, 10, 1], extra: [7], symbol: '7b9' },
  '7#9': { core: [4, 10, 3], extra: [7], symbol: '7#9' },
} as const satisfies Record<string, { core: readonly number[]; extra: readonly number[]; symbol: string }>;
export type Quality = keyof typeof QUALITIES;

export interface Chord {
  root: number;
  quality: Quality;
  name: string;
}

export const mod12 = (n: number) => ((n % 12) + 12) % 12;

const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const LETTERS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** Relative-major tonics conventionally written with flats. */
const FLAT_MAJORS = new Set([5, 10, 3, 8, 1]);

export function parseKey(text: string): Key {
  const m = /^\s*([A-Ga-g])([#b]?)\s*(major|maj|minor|min|m)?\s*$/.exec(text);
  if (!m) throw new Error(`Unknown key "${text}". Try "E major" or "F# minor".`);
  const tonic = mod12(LETTERS[m[1].toUpperCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0));
  const mode: Mode = m[3]?.startsWith('min') || m[3] === 'm' ? 'minor' : 'major';
  const key = { tonic, mode, name: '' };
  key.name = `${pcName(tonic, key)} ${mode}`;
  return key;
}

export const relativeMajor = (key: Pick<Key, 'tonic' | 'mode'>) =>
  key.mode === 'major' ? key.tonic : mod12(key.tonic + 3);

export const inKey = (pitch: number, key: Pick<Key, 'tonic' | 'mode'>) =>
  [0, 2, 4, 5, 7, 9, 11].includes(mod12(pitch - relativeMajor(key)));

export function pcName(pc: number, key: Pick<Key, 'tonic' | 'mode'>): string {
  return (FLAT_MAJORS.has(relativeMajor(key)) ? FLAT : SHARP)[mod12(pc)];
}

export function makeChord(root: number, quality: Quality, key: Key): Chord {
  // Chords from outside the key are borrowed or slide down into place, so they read better as flats.
  const name = inKey(root, key) ? pcName(root, key) : FLAT[mod12(root)];
  return { root: mod12(root), quality, name: name + QUALITIES[quality].symbol };
}

export function chordTones(c: Chord): number[] {
  const q = QUALITIES[c.quality];
  return [0, ...q.core, ...q.extra].map((i) => mod12(c.root + i));
}

export interface MelodyScale {
  /** Notes that can be used anywhere over the chord. */
  all: Set<number>;
  /** Notes good enough to land on: chord tones and colour, minus the root over a major 7th. */
  strong: Set<number>;
}

/**
 * The key's scale bent to fit the chord, minus any note a semitone above a chord tone.
 * Those are the notes that sour a ringing maj9 or m9 voicing.
 */
export function melodyScale(c: Chord, key: Key): MelodyScale {
  const major = [0, 2, 4, 5, 7, 9, 11].map((i) => mod12(i + relativeMajor(key)));
  const q = QUALITIES[c.quality];
  const tones = new Set([0, ...q.core].map((i) => mod12(c.root + i)));
  const fifth = mod12(c.root + 7);
  const guard = new Set([...tones, fifth]);
  const all = new Set<number>(tones);
  if (!major.includes(mod12(c.root + 6)) || major.includes(fifth)) all.add(fifth);
  for (const pc of major) {
    if (!guard.has(mod12(pc - 1)) && !tones.has(mod12(pc + 1))) all.add(pc);
  }
  const strong = new Set([...tones, fifth].filter((pc) => all.has(pc)));
  if ((q.core as readonly number[]).includes(11)) strong.delete(c.root);
  return { all, strong };
}
