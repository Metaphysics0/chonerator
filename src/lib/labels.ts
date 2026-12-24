import type { Mood, RiffParams, Style } from './engine';

export const APP_NAME = 'Noodlerator';
export const SOURCE_URL = 'https://github.com/Metaphysics0/noodlerator';

/** Options the player has settled on; null means "surprise me". */
export type Pins = { [K in 'key' | 'mood' | 'tempo']: RiffParams[K] | null };

export const STYLE_INFO: Record<Style, { name: string; about: string; tint: string }> = {
  'chord-melody': { name: 'Chord melody', about: 'Rich chords with a tune on top', tint: '#f4a3b4' },
  interlock: { name: 'Interlock', about: 'Two guitars weaving 16ths', tint: '#86d6c9' },
  cascade: { name: 'Cascade', about: 'Arpeggios spilling into pull-offs', tint: '#a5b8ff' },
  'neo-soul': { name: 'Neo-soul', about: 'Chops, mutes and double-stops', tint: '#f3bd74' },
  lofi: { name: 'Lo-fi', about: 'Slow, sparse and swung', tint: '#c3d08b' },
  'post-hardcore': { name: 'Post-hardcore', about: 'Palm-muted climbs, overdriven', tint: '#ff8770' },
};

export const MOOD_NAMES: Record<Mood, string> = {
  dreamy: 'Dreamy', warm: 'Warm', melancholic: 'Melancholic', bright: 'Bright', nocturnal: 'Nocturnal', restless: 'Restless',
};

export const TONICS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
export const MINOR_TONICS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
export const LEVELS = ['Gentle', 'Easy', 'Medium', 'Tricky', 'Show-off'];
