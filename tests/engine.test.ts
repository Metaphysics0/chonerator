import { describe, expect, test } from 'bun:test';
import * as alphaTab from '@coderline/alphatab';
import { TUNINGS, VIBE_IDS, type VibeId, generateRiff, vibeOf } from '../src/lib/engine';
import { critique } from '../src/lib/engine/critic';
import { parseRhythm } from '../src/lib/engine/lead';
import { PADS, parsePattern, split } from '../src/lib/engine/patterns';
import { QUALITIES, type Quality, makeChord, melodyScale, parseKey } from '../src/lib/engine/theory';
import { findVoicings, isPlayableShape } from '../src/lib/engine/voicings';
import { splitDuration, toAlphaTex } from '../src/lib/export/alphatex';
import { toGuitarPro, toMidi } from '../src/lib/export/files';
import { errorsIn, sweep } from './sweep';

describe('theory and voicings', () => {
  test('keys', () => {
    expect(parseKey('f# minor').name).toBe('F# minor');
    expect(parseKey('Db').name).toBe('Db major');
    expect(() => parseKey('H major')).toThrow();
  });

  test('every song has playable chords on every root, in its own tuning and in standard', () => {
    const key = parseKey('C major');
    for (const id of VIBE_IDS) for (const tuning of new Set([vibeOf(id).tuning, 'standard'] as const)) for (const part of [vibeOf(id).a, vibeOf(id).b]) {
      for (const shape of [part.shape, part.shape2]) for (const quality of Object.keys(QUALITIES) as Quality[]) for (let root = 0; root < 12; root++) {
        const found = findVoicings(makeChord(root, quality, key), shape, shape.center[0], TUNINGS[tuning].open);
        if (!found.length) throw new Error(`${id} ${tuning}: nothing for ${root} ${quality} on ${JSON.stringify(shape)}`);
        expect(found.every((v) => isPlayableShape(v.notes))).toBe(true);
      }
    }
  });

  test('melody scale avoids the 4th over a major chord and the b6 over a minor 9th', () => {
    const key = parseKey('C major');
    expect(melodyScale(makeChord(0, 'maj9', key), key).all.has(5)).toBe(false);
    expect(melodyScale(makeChord(9, 'm9', key), key).all.has(5)).toBe(false);
  });
});

test('every pattern fills exactly half a bar', () => {
  for (const id of VIBE_IDS) for (const part of [vibeOf(id).a, vibeOf(id).b]) {
    for (const entries of Object.values(part.play)) for (const [, bar] of entries) split(bar).forEach(parsePattern);
    part.comp?.forEach((bar) => split(bar).forEach(parsePattern));
  }
  PADS.forEach((bar) => split(bar).forEach(parsePattern));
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

  test('full bars and playable shapes in every song, mood and difficulty', () => {
    for (const r of sweep) expect(errorsIn(r)).toEqual([]);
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
      const strings = [...TUNINGS[r.tuning].open.slice(1)];
      for (const track of score.tracks) expect(track.staves[0].tuning).toEqual(strings);
      r.guitars.forEach((g, t) => {
        const bars = score.tracks[t].staves[0].bars;
        expect(bars.length).toBe(g.bars.length);
        g.bars.forEach((bar, b) => {
          const beats = bars[b].voices[0].beats;
          // Written length: a grace note opening the next bar shortens playback of this one, which is correct.
          const written = beats.filter((x) => !x.graceType).reduce((a, x) => a + x.displayDuration, 0);
          expect(Math.round(written)).toBe(3840);
          const main = beats.filter((x) => !x.graceType).flatMap((x) => x.notes.filter((n) => !n.isTieDestination));
          const read = main.map((n) => `${strings.length + 1 - n.string}:${n.isDead ? 'x' : n.fret}`).sort();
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

test('spelling out the random choices recreates the same riff', () => {
  for (let seed = 1; seed < 12; seed++) {
    const riff = generateRiff({ seed });
    expect(toAlphaTex(generateRiff(riff.params))).toBe(toAlphaTex(riff));
  }
});

describe('song signatures', () => {
  const riffs = (vibe: VibeId, tuning: 'song' | 'standard' = 'song') =>
    Array.from({ length: 12 }, (_, seed) => generateRiff({ vibe, seed, tuning, complexity: 3, bars: 8 }));

  test('Storey comes first', () => expect(VIBE_IDS[0]).toBe('storey'));

  test('Decafo sweeps one note at a time across at least four neighbouring strings, on 7 strings or 6', () => {
    for (const tuning of ['song', 'standard'] as const) for (const r of riffs('decafo', tuning)) {
      const strings = TUNINGS[r.tuning].open.length - 1;
      expect(strings).toBe(tuning === 'song' ? 7 : 6);
      const swept = r.guitars[0].bars.slice(0, 4).some((bar) => bar.some((_, i) => {
        const run = bar.slice(i, i + 4);
        return run.length === 4 && run.every((e, j) => e.notes.length === 1 && e.notes[0].string === run[0].notes[0]?.string - j);
      }));
      expect(swept).toBe(true);
    }
  });

  test('Peas taps the bass string and pulls off to a lower fret', () => {
    let taps = 0;
    for (const r of riffs('peas')) for (const g of r.guitars) {
      const events = g.bars.flat();
      events.forEach((e, i) => {
        const tapped = e.notes.find((n) => n.tap && n.string >= 4);
        if (!tapped) return;
        taps++;
        const next = events[i + 1]?.notes.find((n) => n.string === tapped.string);
        if (tapped.to) expect(next!.fret).toBeLessThan(tapped.fret);
      });
    }
    expect(taps).toBeGreaterThan(12);
  });
});

describe('playing it', () => {
  test('nothing asks for a leap the hand cannot make, and the melody sings', () => {
    for (const id of VIBE_IDS) {
      const reports = sweep.filter((r) => r.params.vibe === id && r.params.complexity < 5)
        .map((r) => ({ bars: r.guitars[0].bars.length, ...critique(r.guitars, r.chords, r.params.tempo, TUNINGS[r.tuning].open) }));
      const bars = reports.reduce((a, r) => a + r.bars, 0);
      expect(reports.reduce((a, r) => a + r.awkward, 0) / bars).toBeLessThan(0.2);
      expect(reports.reduce((a, r) => a + r.leaps, 0) / reports.length).toBeLessThan(0.3);
    }
  });
});
