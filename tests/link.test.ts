import { expect, test } from 'bun:test';
import { MOODS, STYLES, generateRiff, rerollBars } from '../src/lib/engine';
import { cook, fromHash, toHash } from '../src/lib/link';

test('a link rebuilds the exact riff, rewritten bars included', () => {
  STYLES.forEach((style, i) => {
    const bars = ([4, 8, 16] as const)[i % 3];
    let riff = generateRiff({ style, mood: MOODS[i], key: i % 2 ? 'C# minor' : 'Db major', bars, seed: 4_000_000_000 + i, ending: i % 2 === 0 });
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
  const broken = ['', 'style=nope', good.replace(/seed=\w+/, 'seed=!!'), good.replace(/bars=8/, 'bars=900'), good.replace(/bpm=\d+/, 'bpm=9999'), good.replace(/key=[^&]+/, 'key=H-major'), `${good}&edits=zz`, `${good}&edits=1.0`];
  for (const hash of broken) expect([hash, fromHash(hash)]).toEqual([hash, null]);
});
