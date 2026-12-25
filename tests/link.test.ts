import { expect, test } from 'bun:test';
import { MOODS, VIBE_IDS, generateRiff, rerollBars } from '../src/lib/engine';
import { cook, fromHash, toHash } from '../src/lib/link';

test('a link rebuilds the exact riff, rewritten bars included', () => {
  VIBE_IDS.forEach((vibe, i) => {
    const bars = ([4, 8, 16] as const)[i % 3];
    let riff = generateRiff({ vibe, mood: i % 2 ? MOODS[i % MOODS.length] : null, tuning: i % 3 ? 'song' : 'standard', key: i % 2 ? 'C# minor' : 'Db major', bars, seed: 4_000_000_000 + i, ending: i % 2 === 0 });
    riff = rerollBars(riff, { seed: 4_294_967_295, bars: [0, bars - 1], guitars: 'both' });
    riff = rerollBars(riff, { seed: 7, bars: [1, 2], guitars: 'second' });
    const recipe = fromHash(`#${toHash(riff)}`);
    expect(recipe).not.toBeNull();
    const copy = cook(recipe!);
    expect(copy.guitars).toEqual(riff.guitars);
    expect(copy.title).toBe(riff.title);
  });
});

test('broken links are refused, not guessed at', () => {
  const good = toHash(generateRiff({ seed: 5, bars: 8 }));
  expect(fromHash(good)).not.toBeNull();
  const broken = ['', 'song=nope', `${good}&mood=silly`, `${good}&tuning=silly`, good.replace(/seed=\w+/, 'seed=!!'), good.replace(/bars=8/, 'bars=900'), good.replace(/bpm=\d+/, 'bpm=9999'), good.replace(/key=[^&]+/, 'key=H-major'), `${good}&edits=zz`, `${good}&edits=1.0`];
  for (const hash of broken) expect([hash, fromHash(hash)]).toEqual([hash, null]);
});
