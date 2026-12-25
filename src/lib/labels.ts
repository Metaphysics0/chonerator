import type { Mood, RiffParams, VibeId } from './engine';

export const APP_NAME = 'Chonerator';
export const SOURCE_URL = 'https://github.com/Metaphysics0/chonerator';

/** Options the player has settled on; null means the song decides. */
export type Pins = { [K in 'key' | 'tempo']: RiffParams[K] | null };

/** What each song is called here, and the colour the page turns while it's picked. */
export const SONGS: Record<VibeId, { name: string; colour: string }> = {
  broswood: { name: 'Broswood', colour: '#f7a9a1' },
  peas: { name: 'Peas', colour: '#b5d86b' },
  otterslide: { name: 'Otterslide', colour: '#7fd2e6' },
  bubblebream: { name: 'Bubble Bream', colour: '#f8b3d8' },
  storey: { name: 'Storey', colour: '#ffc94d' },
  floofy: { name: 'Floofy', colour: '#cfc0f4' },
  toast: { name: 'Toast', colour: '#e9b67f' },
  planecod: { name: 'Plane Cod', colour: '#9dbbe0' },
  shibainuya: { name: 'Shiba Inuya', colour: '#ffac61' },
  nevermint: { name: 'Never Mint', colour: '#9be0be' },
  decafo: { name: 'Decafo', colour: '#d0b79c' },
  lemonpie: { name: 'Lemon Meringue Pie', colour: '#f6e05a' },
  potion: { name: 'Potion and the Beast', colour: '#79c9b9' },
  chiropractor: { name: 'Chiropractor', colour: '#c6ccd6' },
};

export const MOOD_NAMES: Record<Mood, string> = {
  dreamy: 'Dreamy', warm: 'Warm', melancholic: 'Melancholic', bright: 'Bright', nocturnal: 'Nocturnal', restless: 'Restless',
};

export const TONICS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
export const MINOR_TONICS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
export const LEVELS = ['Gentle', 'Easy', 'Medium', 'Tricky', 'Show off'];
