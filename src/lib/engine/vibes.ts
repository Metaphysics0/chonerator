import { type Loop } from './harmony';
import { type LeadStyle } from './lead';
import { type PatternSet } from './patterns';
import { type TuningName } from './tunings';
import { type Second } from './types';
import { type Shape } from './voicings';

/**
 * One recipe per song. Each describes how a song is played (hand shapes, picking, movement
 * between chords, what the second guitar is up to), never its notes. Riffs are always new.
 */
export interface Part {
  play: PatternSet;
  shape: Shape;
  /** Chord shapes for the second guitar. */
  shape2: Shape;
  second: [Second, number][];
  /** Bars the second guitar uses when it comps. */
  comp?: string[];
  lead?: LeadStyle;
  /** The first guitar floats over the chords; the second one spells them out. */
  free?: boolean;
  /** The string its single-string voice lives on; the third if left out. */
  line?: number;
}
export interface Vibe {
  song: string;
  artist: string;
  tempo: [number, number];
  /** General MIDI guitar: 24 nylon, 27 clean, 29 overdriven. */
  program: number;
  tuning: TuningName;
  /** Keys that suit the song's shapes, used unless the player picks one. */
  keys: string[];
  loops: Loop[];
  /** Let a jazzy extra chord lead into the next phrase now and then. */
  passing?: boolean;
  a: Part;
  b: Part;
}

const low4 = [6, 5, 4, 3];
const mid4 = [5, 4, 3, 2];
const top4 = [4, 3, 2, 1];

/** In the order they are listed; the first is what a new visitor hears. */
export const VIBES = {
  // One guitar pushes chords ahead of the beat while the other leaps up and spills back down.
  storey: {
    song: 'Story', artist: 'CHON', tempo: [138, 156], program: 27, tuning: 'standard',
    keys: ['E major', 'A major', 'B major', 'D major', 'C# minor', 'F# minor'],
    loops: [
      [[2, 'm7'], [4, 'm7'], [2, 'm7'], [9, 'm9']],
      [[2, 'm9'], [4, 'm7'], [5, 'maj9'], [7, '69']],
      [[5, 'maj9'], [4, 'm7'], [2, 'm9'], [9, 'm9']],
      [[9, 'm9'], [5, 'maj9'], [2, 'm9'], [7, '9sus']],
    ],
    a: {
      free: true,
      play: {
        call: [
          [1, 'r . . . 0 . 1 . | 2 . . . 3 . . .'],
          [2, 'r . . . . . 0 . | 1 ^ . 2 ^ 3 . .'], [2, 'r . . . 0 . 1 . | 2 . 3 . ^ . v .'],
          [3, 'r . . . . . 0 1 | ^ 2 ^ 3 . t . v'], [3, 'r . . . 0 1 2 ^ | 3 . t v . t v .'],
        ],
        reply: [
          [1, '3 . . . - . . . | - . . . . . . .'],
          [2, '^ . v v - . v . | - . . . . . . .'], [2, '. . ^ v v v - v | v . - . . . . .'],
          [3, '. . t v v v - ^ | t v v v - v - v'], [3, '^ v v v - v v v | - v v . t v . .'],
        ],
        end: [
          [1, '3 . . . . . . . | - . . . . . . .'], [2, '^ v v - v v . - | . . = . . . . .'],
          [3, '. . t v v v - v | [- v - v - v] = . . .'], [3, '^ v v v - ^ t v | v - v v = . . .'],
        ],
      },
      shape: { strings: [top4], bass: 'any', center: [9, 11, 12] },
      shape2: { strings: [[6, 4, 3, 2], mid4], bass: 'root', center: [3, 4, 5] },
      second: [['comp', 1]],
      comp: ['S . . S . . . . | . . . . . . U .', 'S . . S . . . . | . . . . . . . .', 'S . . . . . S . | . . . . . . U .'],
    },
    b: {
      play: {
        call: [
          [1, 'B . . . im . . . | 3 . . . im . . .'],
          [2, '3 . Bm . im . 3 . | 3 . Bm . i+ . Bm .'], [2, '3 . Bm . 1m . 2 . | 3 . Bm . im . 1m .'],
          [3, '3 . Bm Bm im . 3 . | 3 . Bm . ^ v - v'], [3, '3 . Bm . im i+m 3 . | ^ v Bm . i+ . i- .'],
        ],
        reply: [
          [1, 'B . . . im . . . | 3 . . . . . . .'],
          [2, 'i . Bm . i- i+ i+ . | 3 . Bm . im . 3 .'], [3, 'i . Bm . i- i+ i+ 2 | 3 ^ v - v . Bm .'],
        ],
        end: [[1, 'S . . . . . . . | . . . . . . . .'], [2, 'r . S . . . S . | . . . . i- i+ i+ .'], [3, 'r . S . . . S . | ^ v - v i- i+ i+ .']],
      },
      shape: { strings: [low4], bass: 'fifth', center: [5, 6, 7] },
      shape2: { strings: [mid4], bass: 'any', center: [9, 11] },
      second: [['parallel', 2], ['harmony', 1], ['lead', 1]],
      lead: 'run',
    },
  },

  // Four-note shapes raked from the top string down, both guitars together, then a ringing chord melody.
  broswood: {
    song: 'Rosewood', artist: 'CHON', tempo: [102, 114], program: 27, tuning: 'standard',
    passing: true,
    keys: ['B major', 'E major', 'A major', 'Db major', 'G# minor', 'C# minor'],
    loops: [
      [[2, 'm9'], [5, 'maj9'], [4, 'm7'], [9, '9sus']],
      [[5, 'maj9'], [7, '69'], [9, 'm9'], [4, 'm7']],
      [[2, 'm9'], [7, '9sus'], [4, 'm7'], [9, 'm9']],
      [[5, 'maj9'], [4, 'm7'], [2, 'm9'], [0, 'maj9']],
    ],
    a: {
      play: {
        call: [
          [1, '3 . 2 . 1 . B . | 3 . 2 . 1 . . .'], [1, '3 . 2 . 1 . B . | . . 3 . 2 . . .'],
          [2, '3 2 1 B 3 2 1 B | 3 2 1 B 3 2 1 B'], [2, '3 2 1 B . 3 2 1 | B . 3 2 1 B . .'],
          [3, '3 2 1 B - 2 1 B | - 2 1 B + 2 1 B'], [3, '3 2 1 B 3 2 1 B | + v 1 B - 2 1 B'],
        ],
        reply: [
          [1, '3 . 2 . 1 . B . | . . . . 3 . - .'],
          [2, '3 2 1 B . 3 2 1 | . B 3 2 . . + .'], [2, '3 2 1 B 3 2 1 B | - 2 1 B . . . .'],
          [3, '3 2 1 B . + 2 1 | . B - 2 1 B ^ v'], [3, '3 2 1 B 3 2 1 B | + v - 2 1 B 1 2'],
        ],
        end: [
          [1, '3 . 2 . 1 . B . | . . . . . . . .'],
          [2, '3 2 1 B 3 2 1 B | - 2 1 . B . . .'], [2, '3 2 1 B - 2 1 B | S . . . . . . .'],
          [3, '3 2 1 B - 2 1 B | [+ v - v - v] = . . .'], [3, '3 2 1 B 3 2 1 B | S . . + ^ v - v'],
        ],
      },
      shape: { strings: [low4], bass: 'fifth', center: [6, 7, 8] },
      shape2: { strings: [mid4], bass: 'any', center: [10, 11, 12] },
      second: [['parallel', 4], ['harmony', 1]],
    },
    b: {
      play: {
        call: [
          [1, 'S . . . + . . . | - . . . . . . .'],
          [2, 'S . 3 . + v . . | b- . . . 2 . 3 .'], [2, 'S . . + . v . - | . . 2 . b3 . . .'],
          [3, 'S . 3 ^ v . - . | b= . + v - . 2 .'], [3, 'S . . D . v - . | b3 . 2 . + ^ v .'],
        ],
        reply: [
          [1, 'S . . . - . . . | . . 2 . . . . .'],
          [2, 'S . . . + . v . | - . 2 . b= . . .'], [3, 'S . . 3 ^ v - . | . b= . 2 . 3 + v'],
        ],
        end: [[1, 'S . . . . . . . | . . . . . . . .'], [2, 'S . . . r . + v | = . . . . . . .'], [3, 'S . + v - v - . | U . . . . . . .']],
      },
      shape: { strings: [low4, [6, 4, 3, 2], mid4], bass: 'fifth', center: [4, 5, 6] },
      shape2: { strings: [top4, mid4], bass: 'any', center: [9, 11] },
      second: [['lead', 2], ['harmony', 1.5], ['pad', 1]],
      lead: 'sing',
    },
  },

  // Hammer-ons climb the chord, then the picking hand taps the bass string an octave up between the hits.
  // The second half is the song's intro: bass and melody pinched, single notes trickling through the gap.
  peas: {
    song: 'Peace', artist: 'CHON', tempo: [80, 92], program: 27, tuning: 'standard',
    passing: true,
    keys: ['Db major', 'Ab major', 'E major', 'B major', 'Bb minor', 'F minor'],
    loops: [
      [[5, 'maj9'], [7, '69'], [4, 'm7'], [9, 'm11']],
      [[5, 'maj9'], [5, 'maj9'], [4, 'm7'], [9, 'm9']],
      [[2, 'm9'], [5, 'maj9'], [0, 'maj9'], [9, 'm9']],
      [[5, 'maj7#11'], [4, 'm7'], [9, 'm9'], [7, '9sus']],
    ],
    a: {
      play: {
        call: [
          [1, 'b1 . 2 . 3 . . . | 2 . B . 1 . . .'], [1, 'b1 ^ 2 . 3 . . . | 2 . 1 . 3 . . .'],
          [2, 'b1 ^ 2 ^ 3 . + v | 2 B 1 3 2 B 1 .'], [2, 'b1 ^ 2 . 3 . t v | 2 B 1 3 2 B 1 .'], [2, 'b1 ^ 2 ^ 3 . - . | 2 1 B 3 2 . T .'],
          [3, 'b1 ^ 2 ^ t v 3 / | 2 B 1 3 2 B 1 .'], [3, 'b1 ^ 2 ^ 3 ^ t v | 2 B 1 3 2 1 T B'],
        ],
        reply: [
          [1, 'b3 . 1 . U . . . | . . . . 2 . . .'],
          [2, 'b3 1 U T b1 . U . | T B 2 3 U . . .'], [2, 'b3 1 U T B . U . | b2 1 3 . . T B .'],
          [3, 'b3 1 U T B 2 T B | 2 3 ^ v U . T B'], [3, 'b3 1 T B 2 3 T B | U . 3 ^ t v . T'],
        ],
        end: [
          [1, 'b1 . 2 . 3 . . . | S . . . . . . .'],
          [2, 'b1 ^ 2 ^ 3 . . . | S . . . . T B .'], [2, 'b3 1 U T b1 . . . | S . . . . . . .'],
          [3, 'b1 ^ 2 ^ t v . . | 3 ^ t v 2 ^ t v'], [3, '3 ^ t v 2 ^ t v | 1 ^ t v b3 . T B'],
        ],
      },
      shape: { strings: [[5, 3, 2, 1], [5, 4, 3, 2], [6, 4, 3, 2]], bass: 'root', center: [7, 8, 9] },
      shape2: { strings: [[6, 4, 3, 2], [5, 4, 3, 2], [5, 3, 2, 1]], bass: 'root', center: [3, 4, 5] },
      second: [['parallel', 3], ['pad', 1.5], ['lead', 1]],
      lead: 'sing',
    },
    b: {
      play: {
        call: [
          [1, 'b3 . . . 2 . . . | 1 . . . 3 . . .'],
          [2, 'b3 . 2 F U . 3 . | b3 . 2 F . U . 3'], [2, 'b3 . 2 1 . 3 . - | b= . 2 1 U . 3 .'],
          [3, 'b3 . 2 1 U . + v | b- . 2 F U 3 2 1'], [3, 'b3 1 2 F U . 3 ^ | v . 2 F U . - v'],
        ],
        reply: [
          [1, 'b3 . . . 2 . . . | U . . . . . . .'],
          [2, 'b3 . 2 F U . - . | b= . . . 2 . 3 .'], [2, 'b3 . 2 1 U . . . | S . . . . . + .'],
          [3, 'b3 . 2 1 U . + v | - v 2 1 B . 3 ^'],
        ],
        end: [
          [1, 'S . . . . . . . | . . . . . . . .'], [2, 'b3 . 2 1 . . . . | S . . . . . . .'],
          [3, 'b3 . 2 1 [+ v - v - v] | S . . . . . + v'],
        ],
      },
      shape: { strings: [[5, 3, 2, 1], [6, 4, 3, 2], [5, 4, 3, 2]], bass: 'root', center: [7, 8, 9] },
      shape2: { strings: [[6, 4, 3, 2], [5, 4, 3, 2], [5, 3, 2, 1]], bass: 'any', center: [3, 4, 5] },
      second: [['parallel', 3], ['pad', 1], ['lead', 1]],
      lead: 'sing',
    },
  },

  // A high note, then a palm-muted trickle underneath it that never stops moving.
  otterslide: {
    song: 'Waterslide', artist: 'CHON', tempo: [82, 92], program: 27, tuning: 'standard',
    passing: true,
    keys: ['E major', 'A major', 'B major', 'D major', 'C# minor', 'F# minor'],
    loops: [
      [[2, 'm9'], [9, 'm7'], [5, 'maj9'], [7, '69']],
      [[5, 'maj9'], [7, '69'], [0, 'maj9'], [9, 'm9']],
      [[2, 'm9'], [4, 'm7'], [5, 'maj9'], [0, 'maj9']],
      [[9, 'm9'], [5, 'maj9'], [0, 'maj9'], [7, '9sus']],
    ],
    a: {
      play: {
        call: [
          [1, '3 . Bm . im . - . | 3 . Bm . im . + .'],
          [2, '3 Bm 1m im i-m . 3 . | + Bm 1m im i-m . - .'], [2, '3 Bm im i-m i-m ^ v / | . Bm 1m im i-m . - v'],
          [3, '3 Bm im i-m i-m ^ v / | . Bm im i+m i-m + v \\'], [3, '3 Bm 1m im i-m ^ v - | / . Bm 1m im i-m ^ v'],
        ],
        reply: [
          [1, '3 . Bm . 1m . . . | - . Bm . im . . .'],
          [2, '3 Bm Bm Bm 2m 2m 2m im | i-m . 3 . - . + .'], [2, '3 Bm 1m im . + . v | - Bm 1m im . . 3 .'],
          [3, '3 Bm Bm Bm im im im i-m | i-m 3 ^ v - Bm im i-m'], [3, '^ v - v = Bm im i-m | - Bm im i-m / . v -'],
        ],
        end: [
          [1, '3 . Bm . 2m . . . | S . . . . . . .'],
          [2, '3 Bm im i-m . Bm im i-m | S . . . . . . .'], [2, '3 Bm im i-m i-m . 3 . | - . v . = . . .'],
          [3, '^ v - v = Bm im i-m | [+ v - v - v] = . . .'], [3, '3 Bm im i-m / . v . | S . . S . . S .'],
        ],
      },
      shape: { strings: [[6, 4, 3, 1], [5, 3, 2, 1], [6, 4, 3, 2], [6, 3, 2, 1]], bass: 'root', center: [4, 5, 7] },
      shape2: { strings: [[5, 3, 2, 1], [5, 4, 3, 2], top4], bass: 'any', center: [11, 12] },
      second: [['comp', 2], ['parallel', 1.5], ['harmony', 1]],
      comp: ['S . . S . . S . | . . . . . . . .', 'S . . S . . S . | . . S . . . S .', 'S . . . . . S . | . . . . S . . .'],
    },
    b: {
      play: {
        call: [
          [1, 'S . . . . . S . | . . . . . . . .'], [2, 'S . . S . . S . | . . . . . . 2 3'], [3, 'S . . S . . S . | . . + v - . 2 .'],
        ],
        reply: [[1, 'S . . . . . S . | . . . . . . . .'], [2, 'S . . S . . S . | . . S . . . . .'], [3, 'S . . S . 2 3 ^ | v . S . . . + v']],
        end: [[1, 'S . . . . . . . | . . . . . . . .'], [2, 'S . . S . . S . | . . . . . . . .'], [3, 'S . x S . x S . | [+ v - v - v] = . . .']],
      },
      shape: { strings: [low4, mid4], bass: 'fifth', center: [4, 5, 6] },
      shape2: { strings: [top4], bass: 'any', center: [11, 12] },
      second: [['lead', 1]],
      lead: 'run',
    },
  },

  // Low stretched shells chugging in threes, a slide up the middle string, an open string left ringing.
  bubblebream: {
    song: 'Bubble Dream', artist: 'CHON', tempo: [92, 102], program: 29, tuning: 'standard',
    keys: ['C major', 'G major', 'D major', 'A minor', 'E minor', 'B minor'],
    loops: [
      [[9, 'm7'], [0, 'maj9'], [9, 'm7'], [7, '69']],
      [[9, 'm7'], [9, 'm7'], [5, 'maj9'], [7, '69']],
      [[2, 'm7'], [9, 'm7'], [0, 'maj9'], [7, '69']],
      [[9, 'm7'], [7, '69'], [5, 'maj9'], [4, 'm7']],
    ],
    a: {
      play: {
        call: [
          [1, 'Bm . 1m . 3 . . . | Bm . 1m . 3 . . .'],
          [2, 'Bm 1m 3 Bm 1m 3 / o | . Bm 1m 3 . / . o'], [2, 'Bm 1m 3 Bm 1m 3 / . | \\ / . Bm 1m 3 . o'],
          [3, 'Bm 1m 3 Bm 1m 3 / o | \\ / . Bm 1m 3 Bm 1m'], [3, 'Bm 1m 3 / o Bm 1m 3 | / o Bm 1m 3 / \\ o'],
        ],
        reply: [
          [1, 'Bm . 1m . 3 . . . | o . . . . . . .'],
          [2, '3 . Bm 1m . 3 / o | \\ . 3 . o . . .'], [2, 'Bm 1m 3 / . o . . | Bm 1m 3 . o . o .'],
          [3, '3 / \\ Bm 1m 3 / o | . Bm 1m 3 / o \\ o'],
        ],
        end: [
          [1, 'Bm . 1m . 3 . . . | S . . . . . . .'],
          [2, 'Bm 1m 3 Bm 1m 3 / o | . . o . H . H .'], [2, 'Bm 1m 3 / . \\ . o | S . . . . . . .'],
          [3, 'Bm 1m 3 Bm 1m 3 / o | H . H H . o . .'], [3, 'Bm 1m 3 / o \\ / o | S . Bm Bm S . . .'],
        ],
      },
      shape: { strings: [[6, 5, 4]], bass: 'root', center: [4, 5, 6], low: true },
      shape2: { strings: [[5, 4, 3], [6, 5, 4]], bass: 'any', center: [7, 9], low: true },
      second: [['parallel', 3], ['harmony', 1.5], ['lead', 0.6]],
      lead: 'drive',
    },
    b: {
      play: {
        call: [
          [1, 'B . 1 . 2 . 3 . | . . . . - . . .'],
          [2, 'B 1 ^ 2 3 ^ v 2 | ^ . B 1 ^ v 1 .'], [2, 'B 1 2 3 ^ v 2 ^ | . . B . 1 2 3 .'],
          [3, 'B 1 ^ 2 3 ^ v 2 | ^ v 1 ^ v - B 1'], [3, 'B 1 2 ^ 3 ^ v 2 | ^ v - v 1 ^ v B'],
        ],
        reply: [
          [1, 'B . 1 . 2 . . . | 3 . . . . . . .'], [2, 'B . 1 2 . / . . | o . B . 1 . 2 .'], [3, 'B 1 2 / . o B 1 | 2 / . o . ^ v -'],
        ],
        end: [[1, 'S . . . . . . . | . . . . . . . .'], [2, 'B 1 2 3 . o . . | S . . . . . . .'], [3, 'B 1 2 3 [+ v - v - v] | H . H . H . . .']],
      },
      shape: { strings: [[6, 4, 3, 2], low4], bass: 'root', center: [7, 8] },
      shape2: { strings: [[5, 4, 3], [6, 5, 4]], bass: 'any', center: [4, 5], low: true },
      second: [['parallel', 1], ['lead', 2]],
      lead: 'drive',
    },
  },

  // Muted notes climb out of the bass, the melody jumps an octave, then a run tumbles back across the whole neck.
  floofy: {
    song: 'Fluffy', artist: 'CHON', tempo: [132, 144], program: 27, tuning: 'standard',
    passing: true,
    keys: ['F# major', 'B major', 'E major', 'Db major', 'Ab major', 'D# minor'],
    loops: [
      [[5, 'maj9'], [4, 'm7'], [2, 'm9'], [7, '9sus']],
      [[5, 'maj9'], [7, '69'], [9, 'm9'], [2, 'm9']],
      [[2, 'm9'], [7, '13'], [0, 'maj9'], [9, 'm9']],
      [[5, 'maj9'], [4, '7b9'], [9, 'm9'], [7, 'm9']],
    ],
    a: {
      play: {
        call: [
          [1, 'Bm . 1m . 2m . 3 . | . . - . . . 2 .'],
          [2, 'Bm . 1m . 2m . 3 . | ^ . v n- n- n- n- .'], [2, 'Bm . 1m . 2m . 3 ^ | v . n- n- n- n- n> .'], [2, 'Bm . 1m . 2m . 3 . | ^ v . 2 . . j .'],
          [3, 'Bm . 1m . 2m . 3 ^ | v n- n- n- n- n- n> .'], [3, 'Bm . 1m . 3 t v n- | n- n> n- n> n- n- n+ .'],
        ],
        reply: [
          [1, 'S . . . . . 2 . | 3 . . . . . . .'],
          [2, 'S . . . 2 . j . | v . v . 2 . 1 .'], [2, 'Bm . 2 . 3 . j . | v n- n- n- n- . 2 .'], [2, 'S . . . . . j v | v n- n- n- n> . . .'],
          [3, 'Bm . j v v n- n- n- | n- n- n> . S . . .'], [3, 'S . . . j t v v | n- n- n- n> n- n> n- n+'],
        ],
        end: [
          [1, 'S . . . . . . . | . . . . 2 . . .'],
          [2, 'S . . . . . . . | X . L . j . v .'], [2, 'Um . Um . Um . U . | S . . . j v v n-'],
          [3, 'Um . Um . Um . U . | S . 3 t v n- n- n>'], [3, 'L . . . 3 t v n- | n- n> n> n- n+ n+ n+ .'],
        ],
      },
      shape: { strings: [low4], bass: 'fifth', center: [6, 7, 8] },
      shape2: { strings: [top4, mid4], bass: 'any', center: [9, 11] },
      second: [['harmony', 2], ['pad', 1.5], ['lead', 1]],
      lead: 'run',
    },
    b: {
      play: {
        call: [
          [1, 'Bm . 2 . 3 . . . | j . . . v . . .'], [2, 'Bm . 2 ^ v . 3 . | j . v . n- . Bm .'], [2, 'Bm . j n- n- n- n> . | 2 . 3 . . . Bm .'],
          [3, 'Bm . j n- n- n- n> n- | n+ n+ n+ . 2 . Bm .'], [3, 'Bm . j v v n- n- . | n+ n+ n- n- n- n- n> .'],
        ],
        reply: [
          [1, 'Bm . 2 . 3 . . . | . . - . . . . .'], [2, 'Bm . 3 n- n- n- n> . | j . . . v . 2 .'], [3, 'Bm . j v v n- n- n- | 3 n- n- n- n> n- n- .'],
        ],
        end: [[1, 'S . . . . . . . | . . . . . . . .'], [2, 'Bm . j . v . n- . | S . . . S . . .'], [3, 'Um . Um . Um . U . | j t v v n- n- n- n>']],
      },
      shape: { strings: [low4], bass: 'fifth', center: [6, 7] },
      shape2: { strings: [mid4, top4], bass: 'any', center: [9, 11] },
      second: [['parallel', 2], ['harmony', 1], ['lead', 1]],
      lead: 'run',
    },
  },

  // Unhurried chord melody: roll the chord, let the top note fall, leave room.
  toast: {
    song: 'Ghost', artist: 'CHON', tempo: [94, 108], program: 27, tuning: 'standard',
    passing: true,
    keys: ['E major', 'A major', 'D major', 'B major', 'F# minor', 'C# minor'],
    loops: [
      [[2, 'm9'], [4, 'm7'], [2, 'm9'], [9, 'm9']],
      [[2, 'm9'], [4, 'm7'], [5, 'maj9'], [4, 'm7']],
      [[5, 'maj9'], [4, 'm7'], [2, 'm9'], [0, 'maj9']],
      [[0, 'maj9'], [4, 'm7'], [5, 'maj9'], [5, 'm69']],
    ],
    a: {
      play: {
        call: [
          [1, 'B . 1 . 2 . 3 . | . . . . - . . .'],
          [2, 'B 1 2 3 v . - . | b= . . 2 . 3 . .'], [2, 'B 1 2 3 . 2 . - | b= . 2 . 3 . . .'],
          [3, 'B 1 2 3 v v - . | F . 2 3 ^ v - .'], [3, 'B 1 2 ^ v 3 v . | b- . 2 3 ^ v 2 1'],
        ],
        reply: [
          [1, 'B . 1 . 2 . 3 . | . . . . . . . .'],
          [2, 'B 1 2 3 2 . . . | b- 1 2 3 . . . .'], [2, 'B 1 2 3 . . + . | b- . 2 . 3 . . .'],
          [3, 'B 1 2 3 2 . 3 ^ | b- 1 2 3 v - v 2'],
        ],
        end: [
          [1, 'S . . . . . . . | . . . . . . . .'], [2, 'B 1 2 3 . . . . | - . v . = . . .'],
          [3, 'B 1 2 3 . . + v | [- v - v - v] = . . .'],
        ],
      },
      shape: { strings: [[6, 4, 3, 2], [5, 4, 3, 2]], bass: 'root', center: [3, 4, 5] },
      shape2: { strings: [mid4, top4], bass: 'any', center: [9, 11] },
      second: [['lead', 2], ['harmony', 1], ['pad', 1]],
      lead: 'sing',
    },
    b: {
      play: {
        call: [
          [1, 'S . . . . . 3 . | - . . . . . . .'], [2, 'S . . 3 . + v . | b- . . . 2 . 3 .'], [3, 'S . 3 ^ v - v . | b= . . D . + v -'],
        ],
        reply: [[1, 'S . . . - . . . | . . . . . . . .'], [2, 'S . . . + . v . | b- . . . . . . .'], [3, 'S . 3 ^ v . - v | b= . 2 3 + v - .']],
        end: [[1, 'S . . . . . . . | . . . . . . . .'], [2, 'S . . . . . + v | = . . . . . . .'], [3, 'S . + v - v - v | S . . . . . . .']],
      },
      shape: { strings: [[6, 4, 3, 2], [5, 4, 3, 2]], bass: 'root', center: [4, 5, 6] },
      shape2: { strings: [top4], bass: 'any', center: [10, 12] },
      second: [['lead', 1]],
      lead: 'run',
    },
  },

  // Nylon strings, a dark minor turnaround, bass notes in threes and harmonics falling in the gaps.
  planecod: {
    song: 'Playing God', artist: 'Polyphia', tempo: [128, 140], program: 24, tuning: 'standard',
    keys: ['E minor', 'A minor', 'D minor', 'B minor', 'F# minor'],
    loops: [
      [[9, 'm9'], [5, 'maj9'], [4, '7b9'], [4, '7b9']],
      [[5, 'maj7#11'], [11, 'm7b5', 1], [4, '7b9', 1], [9, 'm9'], [9, 'm9']],
      [[9, 'm9'], [2, 'm9'], [4, '7b9'], [9, 'm9']],
      [[9, 'm9'], [7, '9'], [5, 'maj9'], [4, '7b9']],
    ],
    a: {
      play: {
        call: [
          [1, 'S . . . . . 3 . | . . . . H . . .'], [1, 'b1 . . . 3 . . . | H . . . . . . .'],
          [2, 'b1 . . . 3 . 2 . | H . H . . . H .'], [2, 'S . . B . . H . | B . . H . . B .'], [2, 'S . . 3 . . B . | . + . v . . - .'],
          [3, 'b1 . x . 3 . 2 . | H . H . Bm . H H'], [3, 'S . . B . H . B | . . H B . ^ v -'],
        ],
        reply: [
          [1, 'S . . . - . . . | . . . . . . . .'],
          [2, 'b3 . . B ^ v B . | o . B . o . . .'], [2, 'S . . 3 . . B . | . + . v . . - .'],
          [3, 'b3 . . B ^ v - B | o . B o . H H .'], [3, 'S . . D . . D . | . - . B . im i-m .'],
        ],
        end: [
          [1, 'S . . . . . . . | . . . . . . . .'],
          [2, 'S . . 3 . . 3 . | B . . . Bm . Bm .'], [2, 'S . . . . . 3 . | . im i-m . B . H .'],
          [3, 'S . . D . . 3 . | [+ v - v - v] B . H .'], [3, 'S . o . 3 . im B | . o . B . B 3 .'],
        ],
      },
      shape: { strings: [low4, [6, 5, 4, 2], [5, 4, 3, 2]], bass: 'root', center: [6, 7, 8] },
      shape2: { strings: [mid4, top4], bass: 'any', center: [5, 9] },
      second: [['comp', 2], ['harmony', 1.5], ['lead', 1]],
      comp: ['S . . . . . . . | . . . . . . . .', 'S . . . . . . . | . . . . U . . .', 'S . . 3 . . U . | . . . . . . . .'],
      lead: 'sing',
    },
    b: {
      play: {
        call: [
          [1, 'B . . . U . . . | . . . . 3 . . .'], [2, 'b3 . . 2 . . 3 . | B . + . v . - .'], [3, 'b3 . 2 ^ v 3 ^ v | B . [^ v - v - v] 2 .'],
        ],
        reply: [[1, 'B . . . U . . . | . . . . . . . .'], [2, 'S . . . x . 3 . | - . v . B . . .'], [3, 'S . x + v - v 2 | B x U . ^ v - v']],
        end: [[1, 'S . . . . . . . | . . . . . . . .'], [2, 'S . . S . . S . | . . . . H . . .'], [3, 'S . . S . . S . | H H . H . Bm Bm .']],
      },
      shape: { strings: [mid4, [6, 4, 3, 2]], bass: 'root', center: [7, 8] },
      shape2: { strings: [top4], bass: 'any', center: [10, 12] },
      second: [['lead', 1.5], ['harmony', 1]],
      lead: 'run',
    },
  },

  // Open strings ringing in threes, then slides and taps darting between them.
  shibainuya: {
    song: 'Shibuya', artist: 'Covet', tempo: [118, 130], program: 27, tuning: 'dadfsharpae',
    keys: ['D major', 'G major', 'A major', 'B minor'],
    loops: [
      [[5, 'maj9'], [5, 'maj9'], [9, 'm7'], [7, '69']],
      [[5, 'maj9'], [7, '69'], [9, 'm7'], [0, 'maj9']],
      [[0, 'maj9'], [9, 'm7'], [5, 'maj9'], [7, '9sus']],
      [[5, 'maj9'], [0, 'maj9'], [7, '69'], [9, 'm7']],
    ],
    a: {
      play: {
        call: [
          [1, '1 . . 2 . . 3 . | 1 . . 2 . . 3 .'], [2, 'B . . 2 . . 3 . | 1 . . 2 . . 3 .'], [2, 'b3 . . o . . 2 . | + . . o . . 2 .'],
          [2, 'S . . . / . ^ v | o . . . / . o .'], [3, 'S . . . / . ^ v | o . + / . o t v'], [3, 'B 1 2 3 x ^ v o | ^ / . 3 . / . o'],
        ],
        reply: [
          [1, '1 . . 2 . . 3 . | 1 . . 2 . . . .'], [2, 'b3 . . / . . o . | . \\ . o . . . .'], [2, 'B . . 2 . . o . | / . . 2 . . o .'],
          [3, 'b3 . / . t v o . | / . t v o . 2 .'], [3, 'B 1 2 3 x ^ v o | t v o ^ v o 2 3'],
        ],
        end: [
          [1, 'S . . . . . . . | . . . . . . . .'], [2, 'B . . 2 . . 3 . | o . . . H . H .'],
          [3, 'S . . / . o . H | . H H . t v o .'], [3, 'B 1 2 3 x t v o | S . . . . . . .'],
        ],
      },
      shape: { strings: [[6, 3, 2, 1], [6, 4, 2, 1], [5, 3, 2, 1], [6, 4, 3, 2]], bass: 'root', center: [5, 6, 7], open: true },
      shape2: { strings: [top4, [5, 3, 2, 1]], bass: 'any', center: [9, 11], open: true },
      second: [['pad', 2], ['lead', 1.5], ['mirror', 1]],
      lead: 'sing',
    },
    b: {
      play: {
        call: [
          [1, 'B . 1 . 2 . 3 . | . . . . o . . .'], [2, 'B 1 2 3 . ^ v o | . 3 . / . . o .'], [3, 'B 1 2 3 x ^ v o | ^ / . t v . / o'],
        ],
        reply: [[1, 'B . 1 . 2 . 3 . | . . . . . . . .'], [2, 'B 1 2 3 . / . o | . \\ . . 2 . o .'], [3, 'B 1 2 3 x / t v | o ^ v o - v o .']],
        end: [[1, 'S . . . . . . . | . . . . . . . .'], [2, 'S . . S . . H . | . . . . . . . .'], [3, 'S . . t v . t v | o . H . H . . .']],
      },
      shape: { strings: [[6, 4, 3, 2], [6, 4, 2, 1], [6, 3, 2, 1], [5, 4, 3, 2]], bass: 'root', center: [5, 7], open: true },
      shape2: { strings: [top4], bass: 'any', center: [10, 12], open: true },
      second: [['lead', 2], ['pad', 1]],
      lead: 'run',
    },
  },

  // One voice climbs a single string in even steps while the open strings above it keep ringing.
  nevermint: {
    song: 'Never Meant', artist: 'American Football', tempo: [132, 144], program: 27, tuning: 'facgce',
    keys: ['F major', 'C major', 'A minor', 'D minor'],
    loops: [
      [[0, 'maj9'], [0, 'maj9'], [9, 'm7'], [5, 'maj9']],
      [[5, 'maj9'], [5, 'maj9'], [0, 'maj9'], [0, 'maj9']],
      [[0, 'maj9'], [4, 'm7'], [5, 'maj9'], [5, 'maj9']],
      [[5, 'maj9'], [9, 'm7'], [0, 'maj9'], [7, '9sus']],
    ],
    a: {
      play: {
        call: [
          [1, 's0 . . . o . . . | O . . . o . . .'], [1, 's0 . . . o . . . | s+ . . . O . . .'],
          [2, 'r . 3 v o . s0 . | O . o . s+ . o .'], [2, 's0 . o . O . s+ . | O . o . s+ . O .'], [2, 'r . 3 v o . s0 . | s+ . o . O . s+ .'],
          [3, 'r . 3 v o . s0 . | O o . s+ . O s+ .'], [3, 's0 . o O s+ . O o | s+ . o O . s+ . o'],
        ],
        reply: [
          [1, 's+ . . . o . . . | O . . . . . . .'],
          [2, 'O . o . s+ . o . | O . o . s+ . . .'], [2, 's+ . o . O . s+ . | s+ . O . o . s+ .'],
          [3, 'O . o . s+ . s+ . | o O o . s- . o .'], [3, 's+ . o O s+ . o O | s- . o . 3 v o .'],
        ],
        end: [
          [1, 's- . . . o . . . | S . . . . . . .'], [2, 's- . o . O . o . | S . . . . . . .'], [2, 's+ . o . O . . . | H . . . H . . .'],
          [3, 's+ . s+ . o O o . | H . H . . . o .'], [3, 's- . o . s- . o . | S . . . 3 v o .'],
        ],
      },
      shape: { strings: [[6, 3, 2, 1], [5, 3, 2, 1], [6, 4, 3, 2], [5, 4, 3, 2]], bass: 'root', center: [3, 4, 5], open: true },
      shape2: { strings: [[6, 4, 2, 1], [6, 3, 2, 1], [5, 3, 2, 1], [6, 4, 3, 2]], bass: 'root', center: [3, 5], open: true },
      second: [['comp', 3], ['pad', 1]],
      comp: ['B . . . 1 . . . | 2 . . . 3 . . .', 'B . . . 2 . . . | 1 . . . . . . .', 'B . . . . . 2 . | . . 3 . . . 1 .'],
    },
    b: {
      play: {
        call: [
          [1, 'S . . . . . . . | 3 . . . 2 . . .'], [2, 'S . . . U . . . | . . 3 . v . o .'], [3, 'S . . . U . . 3 | v . o . U . 3 v'],
        ],
        reply: [[1, 'S . . . . . . . | U . . . . . . .'], [2, 'S . . . U . . . | 3 . v . o . . .'], [3, 'S . . . U . ^ v | o . s . s+ . o O']],
        end: [[1, 'S . . . . . . . | . . . . . . . .'], [2, 'S . . . . . S . | . . . . o . . .'], [3, 'S . . . . . S . | . . H . H . . .']],
      },
      shape: { strings: [[6, 4, 3, 2], [5, 4, 3, 2], [6, 3, 2, 1]], bass: 'root', center: [3, 5], open: true },
      shape2: { strings: [top4], bass: 'any', center: [9, 11], open: true },
      second: [['lead', 2], ['mirror', 1]],
      lead: 'sing',
    },
  },

  // Wide triads swept across a 7-string, six notes to the beat, over low muted stabs.
  // The second half drops to a palm-muted pedal note with the melody poking out on top.
  decafo: {
    song: 'CAFO', artist: 'Animals as Leaders', tempo: [124, 138], program: 29, tuning: 'seven',
    keys: ['F# minor', 'E minor', 'G minor', 'B minor', 'C# minor'],
    // Long stretches on one chord, so the sweep turns hypnotic before it moves.
    loops: [
      [[9, 'm9'], [9, 'm9'], [5, 'maj9'], [5, 'maj9']],
      [[9, 'm9'], [9, 'm9'], [5, 'maj9'], [4, 'm7']],
      [[9, 'm9'], [9, 'm9'], [0, 'maj9'], [7, '69']],
      [[9, 'm9'], [5, 'maj9'], [2, 'm9'], [4, 'm7']],
    ],
    a: {
      play: {
        call: [
          [1, 'a0 . a2 . a3 . a4 . | a5 . a4 . a3 . a2 .'], [1, 'a0 . a2 . a3 . a4 . | a5 . . . a4 . . .'],
          [2, '[a0 a1 a2 a3 a4 a5] a6 a5 a4 a3 | a2 a3 a4 a3 a2 a3 a4 a5'], [2, '[a0 a1 a2 a3 a4 a5] [a6 a5 a4 a3 a2 a3] | a4 . a2 a3 a4 a5 a4 a3'],
          [2, 'a0 a1 a2 a3 a4 a5 a6 a5 | [a4 a3 a2 a3 a4 a5] a4 a3 a2 a0'],
          [3, '[a0 a1 a2 a3 a4 a5] [a6 a5 a4 a3 a2 a0] | [a2 a3 a4 a2 a3 a4] [a5 a4 a3 a2 a3 a4]'],
          [3, '[a0 a1 a2 a3 a4 a5] [a6 a5 a4 a3 a2 a3] | [a4 a5 a4 a3 a2 a0] [a1 a2 a3 a4 a5 a6]'],
          [3, '[a0 a1 a2 a3 a4 a5] [a4 a3 a2 a3 a4 a5] | [a6 a5 a4 a3 a4 a3] [a2 a3 a2 a0 a1 a2]'],
        ],
        reply: [
          [1, 'a0 . a2 . a3 . a4 . | a5 . . . . . . .'],
          [2, '[a0 a1 a2 a3 a4 a5] a6 a5 a4 a3 | a2 a3 a4 . a5 . a4 .'], [2, '[a0 a1 a2 a3 a4 a5] [a6 a5 a4 a3 a2 a0] | a2 a3 a4 a5 a6 a5 a4 .'],
          [3, '[a0 a1 a2 a3 a4 a5] [a6 a5 a4 a3 a2 a3] | [a4 a2 a3 a4 a3 a2] [a0 a1 a2 a3 a4 a5]'],
          [3, '[a0 a1 a2 a3 a4 a5] [a6 a5 a6 a5 a4 a3] | [a2 a0 a1 a2 a3 a4] [a5 a4 a3 a4 a3 a2]'],
        ],
        end: [
          [1, 'a0 . a2 . a3 . a4 . | P . . . . . . .'],
          [2, '[a0 a1 a2 a3 a4 a5] a6 . a5 . | P . . . . . . .'], [2, 'a0 a1 a2 a3 a4 a5 a6 a5 | Pm Pm . Pm Pm . P .'],
          [3, '[a0 a1 a2 a3 a4 a5] [a6 a5 a4 a3 a2 a0] | Pm Pm . Pm Pm . P .'], [3, '[a0 a1 a2 a3 a4 a5] [a6 a5 a4 a3 a2 a3] | [a4 a5 a6 a5 a4 a3] P . . .'],
        ],
      },
      shape: { strings: [[6, 5, 4, 3]], bass: 'root', center: [7, 9, 12] },
      shape2: { strings: [[6, 5, 4, 3]], bass: 'root', center: [3, 5] },
      second: [['comp', 3], ['lead', 1]],
      comp: ['Pm . . . . . Pm . | . . . . . . . .', 'Pm Pm . Pm Pm . . . | . . . . . . Pm .', 'Pm . . . . . . . | . . Pm . . Pm . .'],
      lead: 'sing',
    },
    b: {
      play: {
        call: [
          [1, 'a0m . a0m . a3 . . . | a0m . a4 . a3 . . .'],
          [2, 'a0m . a0m a0m a4 . a0m a0m | a0m . a5 . a3 . . .'], [2, 'a0m a0m . a5 . a0m a0m . | a4 . a0m . a3 . a4 .'],
          [3, 'a0m . a0m a0m a4 . a0m a0m | a5 . a0m a0m [a0 a1 a2 a3 a4 a5]'], [3, 'a0m a0m a4 a0m a0m a5 a0m a0m | a4 t v . a5 t v .'],
        ],
        reply: [
          [1, 'a0m . a0m . a4 . . . | a3 . . . . . . .'], [2, 'a0m . a0m a0m a3 . a0m a0m | a4 . a5 . a4 . . .'], [3, 'a0m a0m a5 a0m a0m a4 a0m a0m | [a6 a5 a4 a3 a2 a0] a0m a0m a0m .'],
        ],
        end: [[1, 'P . . . . . . . | . . . . . . . .'], [2, 'Pm Pm . Pm Pm . P . | . . . . Pm Pm . .'], [3, 'Pm Pm . Pm Pm . P . | [a0 a1 a2 a3 a4 a5] P . . .']],
      },
      shape: { strings: [[6, 5, 4, 3]], bass: 'root', center: [3, 5] },
      shape2: { strings: [top4], bass: 'any', center: [10, 12] },
      second: [['lead', 2], ['pad', 1]],
      lead: 'run',
    },
  },

  // One guitar snaps off open strings while the other chops funk chords; then a tremolo melody over driving chords.
  lemonpie: {
    song: 'Lemon Meringue Tie', artist: 'Dance Gavin Dance', tempo: [146, 158], program: 29, tuning: 'dropd',
    // Keys that hold the open E and B strings the licks pull off to.
    keys: ['D major', 'G major', 'A major', 'E minor', 'B minor', 'F# minor'],
    loops: [
      [[9, 'm9'], [9, 'm9'], [5, 'maj9'], [7, '69']],
      [[5, 'maj9'], [7, '69'], [9, 'm9'], [0, 'maj9']],
      [[2, 'm9'], [2, 'm9'], [5, 'maj9'], [4, 'm7']],
      [[5, 'maj9'], [9, 'm9'], [4, 'm7'], [7, '9sus']],
    ],
    a: {
      line: 1,
      play: {
        call: [
          [1, 's0 . . . p . . . | s+ . . . p . . .'],
          [2, 's0 . p . s+ . p . | s+ . p . s- . p .'], [2, 's0 . p . s+ . s+ . | p . s- . p . . .'], [2, 's0 s+ . p . s+ . p | . s- . p . . 3 .'],
          [3, 's0 p s+ p s+ . p . | s+ p s- p s- . p .'], [3, 's0 . p . s+ . p s+ | s+ p s- . p . 3 ^'],
        ],
        reply: [
          [1, 's- . . . p . . . | s+ . . . . . . .'],
          [2, 's- . p . s+ . p . | s+ . . . , . s- .'], [2, 'Q . x Q . x Q . | + . v . - . . .'],
          [3, 's- p s+ p s+ p s+ . | , , , , s- , , ,'], [3, 'Q . x Q . x Q . | ^ v - v 2 ^ v .'],
        ],
        end: [
          [1, 'S . . . . . . . | . . . . . . . .'], [2, 'S . x x x x x x | S . . . . . . .'], [2, 's- . p . . . U . | U . x x U . . .'],
          [3, 'S . x x x x S . | x x S . Q . x x'], [3, 'Q . x Q . x Q x | 3 ^ v - v 2 ^ v'],
        ],
      },
      shape: { strings: [[5, 4, 3, 2], top4], bass: 'any', center: [5, 7, 8] },
      shape2: { strings: [[5, 4, 3, 2]], bass: 'fifth', center: [5, 7] },
      second: [['comp', 4], ['harmony', 1]],
      comp: ['S . x x x x x x | S . . . . . . .', 'S . x x S . x x | . . S . . . x x', 'Q . x Q . x Q . | . . Q . x x Q .'],
    },
    b: {
      line: 2,
      play: {
        call: [
          [1, 's0 . . . . . s+ . | . . . . s+ . . .'], [2, 's0 . , . , . s+ . | , . , . s+ . , .'], [2, 's0 , , , s+ , , , | s+ . . . s- . . .'],
          [3, 's0 , , , , , s+ , | , , , , s+ , , ,'], [3, 's0 , , , s+ , , , | s+ , , , s- , , ,'],
        ],
        reply: [
          [1, 's- . . . . . s+ . | . . . . . . . .'], [2, 's- . , . , . s+ . | , . , . s- . , .'], [3, 's- , , , , , s+ , | , , s+ , , , s- ,'],
        ],
        end: [[1, 's- . . . . . . . | S . . . . . . .'], [2, 's- . , . s- . , . | S . . . . . . .'], [3, 's+ , , , s+ , , , | 3 ^ v - v 2 ^ v']],
      },
      shape: { strings: [top4], bass: 'any', center: [7, 9] },
      shape2: { strings: [low4, [6, 4, 3, 2]], bass: 'fifth', center: [4, 5, 7] },
      second: [['comp', 1]],
      comp: ['S . S . S . S . | S . S . S . S .', 'L . L . L . L . | S . . . L . L .', 'S . x x S . x x | S . S . x x S .'],
    },
  },
} satisfies Record<string, Vibe>;

export type VibeId = keyof typeof VIBES;
export const VIBE_IDS = Object.keys(VIBES) as VibeId[];
export const vibeOf = (id: VibeId): Vibe => VIBES[id];
