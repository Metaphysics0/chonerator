/** Open-string MIDI pitches by string number, 1 = the thinnest string. Index 0 is unused. */
export type Tuning = readonly number[];

export const TUNINGS = {
  standard: { name: 'E A D G B E', open: [0, 64, 59, 55, 50, 45, 40], tex: 'E4 B3 G3 D3 A2 E2' },
  dadfsharpae: { name: 'D A D F# A E', open: [0, 64, 57, 54, 50, 45, 38], tex: 'E4 A3 F#3 D3 A2 D2' },
  facgce: { name: 'F A C G C E', open: [0, 64, 60, 55, 48, 45, 41], tex: 'E4 C4 G3 C3 A2 F2' },
  dropd: { name: 'D A D G B E', open: [0, 64, 59, 55, 50, 45, 38], tex: 'E4 B3 G3 D3 A2 D2' },
  seven: { name: 'B E A D G B E', open: [0, 64, 59, 55, 50, 45, 40, 35], tex: 'E4 B3 G3 D3 A2 E2 B1' },
} as const satisfies Record<string, { name: string; open: Tuning; tex: string }>;
export type TuningName = keyof typeof TUNINGS;
