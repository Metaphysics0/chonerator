import { MOODS, type Riff, TUNINGS, VIBE_IDS, generateRiff } from '../src/lib/engine';
import { critique } from '../src/lib/engine/critic';

/** Riffs covering every song, mood and difficulty. */
export const sweep: Riff[] = [];
let seed = 1;
for (const vibe of VIBE_IDS) for (const mood of [null, null, ...MOODS]) for (const complexity of [1, 3, 5]) {
  // Half in the song's own keys, half in whatever the player might ask for.
  const key = [undefined, 'C# minor', undefined, 'Bb major', undefined, 'F minor'][seed % 6];
  sweep.push(generateRiff({
    seed: seed++, vibe, mood, complexity, key, bars: ([4, 8, 16] as const)[seed % 3], ending: seed % 2 === 0, tuning: seed % 5 === 0 ? 'standard' : 'song',
  }));
}
export const errorsIn = (r: Riff) => critique(r.guitars, r.chords, r.params.tempo, TUNINGS[r.tuning].open).errors;
