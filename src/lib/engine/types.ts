import { type ChordSpan, type Mood } from './harmony';
import { type Texture } from './patterns';
import { type Chord, type Key } from './theory';
import { type Voicing } from './voicings';

export const QUARTER = 960;
export const STEP = 240; // one 16th
export const HALF = 1920;
export const BAR = 3840;

export const STYLES = ['chord-melody', 'interlock', 'cascade', 'neo-soul', 'lofi', 'post-hardcore'] as const;
export type Style = (typeof STYLES)[number];

export interface RiffNote {
  string: number;
  fret: number;
  /** How this note connects to the next one on its string. */
  to?: 'hammer' | 'slide';
  dead?: boolean;
  ring?: boolean;
  /** Palm muted. */
  muted?: boolean;
  vibrato?: boolean;
}

export interface RiffEvent {
  /** Ticks from the start of the bar. */
  at: number;
  dur: number;
  /** Empty means a rest. */
  notes: RiffNote[];
  role: 'chord' | 'melody' | 'dead' | 'rest';
  /** Quick note(s) played just before the beat, hammered or slid into `notes`. */
  grace?: RiffNote[];
  staccato?: boolean;
}

export type Bar = RiffEvent[];

export interface ChordSlot {
  bar: number;
  half: 0 | 1;
  halves: number;
  chord: Chord;
}

export interface GuitarPart {
  name: string;
  bars: Bar[];
  voicings: Voicing[];
}

export interface RiffParams {
  seed: number;
  key: string;
  mood: Mood;
  style: Style;
  bars: 4 | 8 | 16;
  tempo: number;
  /** 1 = beginner friendly, 5 = show-off. */
  complexity: number;
  /** Adds a final ringing chord so the riff ends instead of looping. */
  ending: boolean;
}

/** What a section was built from, kept so single bars can be rewritten later. */
export interface SectionPlan {
  bar: number;
  bars: number;
  name: string;
  texture: Texture;
  second: Second;
  /** Pattern pair for each bar of the first guitar. */
  layout: [string, string][];
  padShape: string[];
  spans: ChordSpan[];
  voicings: [Voicing[], Voicing[]];
}

/** How the second guitar relates to the first. */
export type Second = 'mirror' | 'parallel' | 'harmony' | 'pad' | 'lead';

/** Rewrites some bars and leaves everything else, including the chords, alone. */
export interface Reroll {
  seed: number;
  /** Zero-based bars to rewrite. */
  bars: number[];
  guitars: 'both' | 'first' | 'second';
}

export interface Riff {
  params: RiffParams;
  title: string;
  key: Key;
  swing: boolean;
  /** General MIDI guitar sound. */
  program: number;
  chords: ChordSlot[];
  sections: SectionPlan[];
  /** Bar holding the final ringing chord, if there is one. */
  endingBar: number | null;
  rerolls: Reroll[];
  guitars: GuitarPart[];
  score: number;
}
