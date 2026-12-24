import { describe, expect, test } from 'bun:test';
import * as alphaTab from '@coderline/alphatab';
import { MOODS, STYLES, type Riff, type RiffParams, generateRiff, rerollBars } from '../src/lib/engine';
import { critique } from '../src/lib/engine/critic';
import { parseRhythm } from '../src/lib/engine/lead';
import { PADS, PATTERNS, parsePattern } from '../src/lib/engine/patterns';
import { QUALITIES, type Quality, makeChord, melodyScale, parseKey } from '../src/lib/engine/theory';
import { findVoicings, isPlayableShape } from '../src/lib/engine/voicings';
import { splitDuration, toAlphaTex } from '../src/lib/export/alphatex';
import { toGuitarPro, toMidi } from '../src/lib/export/files';

const sweep: Riff[] = [];
let seed = 1;
for (const style of STYLES) for (const mood of MOODS) for (const complexity of [1, 3, 5]) {
  const key = ['E major', 'C# minor', 'Bb major', 'F minor', 'G major'][seed % 5];
  sweep.push(generateRiff({ seed: seed++, style, mood, complexity, key, bars: ([4, 8, 16] as const)[seed % 3], ending: seed % 2 === 0 }));
}

describe('theory and voicings', () => {
  test('keys', () => {
    expect(parseKey('f# minor').name).toBe('F# minor');
    expect(parseKey('Db').name).toBe('Db major');
    expect(() => parseKey('H major')).toThrow();
  });

  test('every chord quality has playable voicings on every root', () => {
    const key = parseKey('C major');
    for (const quality of Object.keys(QUALITIES) as Quality[]) for (let root = 0; root < 12; root++) for (const rooted of [true, false]) {
      const found = findVoicings(makeChord(root, quality, key), { rooted, center: 7, minNotes: 4 });
      expect(found.length).toBeGreaterThan(0);
      expect(found.every((v) => isPlayableShape(v.notes))).toBe(true);
    }
  });

  test('melody scale avoids the 4th over a major chord and the b6 over a minor 9th', () => {
    const key = parseKey('C major');
    expect(melodyScale(makeChord(0, 'maj9', key), key).all.has(5)).toBe(false);
    expect(melodyScale(makeChord(9, 'm9', key), key).all.has(5)).toBe(false);
  });
});

test('every pattern fills exactly half a bar', () => {
  for (const set of Object.values(PATTERNS)) for (const entries of Object.values(set)) for (const [, p] of entries) parsePattern(p);
  PADS.flat().forEach(parsePattern);
  expect(() => parsePattern('B . .')).toThrow();
  expect(parseRhythm('n . . . n n n n [nnnnnn] n . . .').length).toBe(12);
});

test('durations split at beats and add back up', () => {
  for (let at = 0; at < 3840; at += 240) for (let dur = 240; at + dur <= 3840; dur += 240) {
    expect(splitDuration(at, dur, new Map()).reduce((a, p) => a + p.dur, 0)).toBe(dur);
  }
  // From beat 2 to two thirds of the way through a sextuplet on beat 3.
  expect(splitDuration(960, 1600, new Map([[1920, 6]]))).toEqual([{ dur: 960, tuplet: 0 }, { dur: 640, tuplet: 6 }]);
});

describe('riffs', () => {
  test('same seed, same riff', () => {
    expect(toAlphaTex(generateRiff({ seed: 42 }))).toBe(toAlphaTex(generateRiff({ seed: 42 })));
    expect(toAlphaTex(generateRiff({ seed: 42 }))).not.toBe(toAlphaTex(generateRiff({ seed: 43 })));
  });

  test('full bars and playable shapes in every style, mood and difficulty', () => {
    for (const r of sweep) expect(critique(r.guitars, r.chords, r.params.tempo).errors).toEqual([]);
  });

  test('hammer-ons and slides always lead to a different fret on the same string', () => {
    for (const r of sweep) for (const g of r.guitars) {
      const events = g.bars.flat();
      events.forEach((e, i) => e.notes.filter((n) => n.to).forEach((n) => {
        const target = events[i + 1]?.notes.find((x) => x.string === n.string);
        expect(target && target.fret !== n.fret).toBe(true);
      }));
    }
  });

  test('Guitar Pro files read back with the same notes, techniques and bar lengths', () => {
    for (const r of sweep) {
      const score = alphaTab.importer.ScoreLoader.loadScoreFromBytes(toGuitarPro(r), new alphaTab.Settings());
      expect(score.tracks.length).toBe(2);
      expect(score.masterBars[0].tripletFeel !== alphaTab.model.TripletFeel.NoTripletFeel).toBe(r.swing);
      r.guitars.forEach((g, t) => {
        const bars = score.tracks[t].staves[0].bars;
        expect(bars.length).toBe(g.bars.length);
        g.bars.forEach((bar, b) => {
          const beats = bars[b].voices[0].beats;
          // Written length: a grace note opening the next bar shortens playback of this one, which is correct.
          const written = beats.filter((x) => !x.graceType).reduce((a, x) => a + x.displayDuration, 0);
          expect(Math.round(written)).toBe(3840);
          const main = beats.filter((x) => !x.graceType).flatMap((x) => x.notes.filter((n) => !n.isTieDestination));
          const read = main.map((n) => `${7 - n.string}:${n.isDead ? 'x' : n.fret}`).sort();
          const sent = bar.flatMap((e) => e.notes.map((n) => `${n.string}:${n.dead ? 'x' : n.fret}`)).sort();
          expect(read).toEqual(sent);
        });
        const links = bars.flatMap((x) => x.voices[0].beats.flatMap((y) => y.notes)).filter((n) => n.isHammerPullOrigin || n.slideOutType).length;
        const wanted = g.bars.flat().flatMap((e) => [...e.notes, ...(e.grace ?? [])]).filter((n) => n.to).length;
        expect(links).toBe(wanted);
      });
      expect(toMidi(r).length).toBeGreaterThan(200);
    }
  });
});

test('the original demos never change', () => {
  // Shared links depend on this. If it fails on purpose, old links will open different riffs.
  const demos: [RiffParams['style'], RiffParams['mood'], string, number, string][] = [
    ['chord-melody', 'dreamy', 'E major', 3, 'tdkj5dyshkok'], ['chord-melody', 'melancholic', 'F# minor', 5, 'y1hv7b4tlz1y'],
    ['interlock', 'bright', 'B major', 3, '2edv0c26x6v6n'], ['cascade', 'dreamy', 'C# minor', 4, '3piuwmws3z3cp'],
    ['neo-soul', 'warm', 'Db major', 3, '30ouhqd8ajk25'], ['neo-soul', 'nocturnal', 'B minor', 4, '1rf7ts42ejvxf'],
    ['lofi', 'warm', 'A major', 2, '3r3quu64uc7u6'], ['lofi', 'melancholic', 'E minor', 3, 'hocmi1ajjusd'],
  ];
  demos.forEach(([style, mood, key, complexity, print], i) => {
    const riff = generateRiff({ style, mood, key, complexity, seed: 101 + i, bars: 16, ending: true });
    expect(Bun.hash(toAlphaTex(riff)).toString(36)).toBe(print);
  });
});

test('spelling out the random choices recreates the same riff', () => {
  for (let seed = 1; seed < 12; seed++) {
    const riff = generateRiff({ seed });
    expect(toAlphaTex(generateRiff(riff.params))).toBe(toAlphaTex(riff));
  }
});

describe('rerolling bars', () => {
  const body = (r: Riff, guitar: number, bar: number) =>
    JSON.stringify(r.guitars[guitar].bars[bar].map((e) => ({ ...e, notes: e.notes.map(({ to, ...n }) => n) })));

  test('changes the chosen bars, keeps the rest, and stays playable', () => {
    for (const r of sweep) {
      const bars = [1, 3];
      const next = rerollBars(r, { seed: 9, bars, guitars: 'both' });
      expect(critique(next.guitars, next.chords, next.params.tempo).errors).toEqual([]);
      expect(next.chords).toEqual(r.chords);
      r.guitars[0].bars.forEach((_, b) => {
        if (bars.includes(b)) return;
        expect(body(next, 0, b)).toBe(body(r, 0, b));
        expect(body(next, 1, b)).toBe(body(r, 1, b));
      });
      expect(bars.some((b) => body(next, 0, b) !== body(r, 0, b))).toBe(true);
      for (const g of next.guitars) g.bars.flat().forEach((e, i, all) => e.notes.filter((n) => n.to).forEach((n) => {
        const target = all[i + 1]?.notes.find((x) => x.string === n.string);
        expect(target && target.fret !== n.fret).toBe(true);
      }));
    }
  });

  test('can rewrite only the second guitar, and replays exactly', () => {
    for (const r of sweep.slice(0, 30)) {
      const edit = { seed: 5, bars: [0, 1, 2, 3], guitars: 'second' } as const;
      const next = rerollBars(r, { ...edit, bars: [...edit.bars] });
      expect(next.guitars[0].bars.map((_, b) => body(next, 0, b))).toEqual(r.guitars[0].bars.map((_, b) => body(r, 0, b)));
      expect(toAlphaTex(rerollBars(r, { ...edit, bars: [...edit.bars] }))).toBe(toAlphaTex(next));
    }
  });
});
