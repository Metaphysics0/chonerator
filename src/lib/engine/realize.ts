import { type Gesture, parsePattern } from './patterns';
import { type Rng } from './rng';
import { type Chord, type Key, type MelodyScale, chordTones, melodyScale, mod12 } from './theory';
import { type Bar, BAR, HALF, QUARTER, type RiffEvent, type RiffNote, STEP } from './types';
import { MAX_FRET, type Pos, STANDARD_TUNING, type Voicing, fingersFor, isPlayableShape, pitchOf } from './voicings';

export interface HalfPlan {
  pattern: string;
  chord: Chord;
  voicing: Voicing;
  /** True when a new chord starts here. */
  fresh: boolean;
}

/** Notes the fretting hand can reach on the top strings without leaving the chord's position. */
class Ladder {
  readonly rungs: Pos[];
  readonly lo: number;
  readonly hi: number;
  constructor(v: Voicing, readonly scale: MelodyScale) {
    this.lo = Math.max(1, v.hi - 4);
    this.hi = Math.min(MAX_FRET, Math.max(v.lo + 4, v.hi + 1));
    const byPitch = new Map<number, Pos>();
    for (const string of [3, 2, 1]) {
      for (let fret = this.lo; fret <= this.hi; fret++) this.add(byPitch, { string, fret });
      if (this.lo <= 2) this.add(byPitch, { string, fret: 0 });
    }
    this.rungs = [...byPitch.values()].sort((a, b) => pitchOf(a) - pitchOf(b));
  }
  private add(map: Map<number, Pos>, p: Pos) {
    if (this.scale.all.has(mod12(pitchOf(p)))) map.set(pitchOf(p), p);
  }
  isStrong(p: Pos) {
    return this.scale.strong.has(mod12(pitchOf(p)));
  }
  /** Moves `steps` rungs from `pitch`, turning back at either end of the reachable range. */
  step(pitch: number, steps: number): Pos {
    let i = this.rungs.findIndex((p) => pitchOf(p) >= pitch);
    if (i < 0) i = this.rungs.length - 1;
    const exact = pitchOf(this.rungs[i]) === pitch;
    let j = i + steps + (!exact && steps > 0 ? -1 : 0);
    if (j < 0 || j >= this.rungs.length) j = i - steps;
    return this.rungs[Math.min(this.rungs.length - 1, Math.max(0, j))];
  }
  /** Next scale note on the same string, for a hammer-on or pull-off. */
  onString(from: Pos, dir: 1 | -1): Pos | null {
    for (let d = 1; d <= 4; d++) {
      const fret = from.fret + dir * d;
      const reachable = (fret >= this.lo && fret <= this.hi) || (fret === 0 && from.fret <= 4);
      if (fret >= 0 && reachable && this.scale.all.has(mod12(STANDARD_TUNING[from.string] + fret))) {
        return { string: from.string, fret };
      }
    }
    return null;
  }
  rungsBelow(pitch: number): number {
    return this.rungs.filter((p) => pitchOf(p) < pitch).length;
  }
  settle(pitch: number): Pos {
    const strong = this.rungs.filter((p) => this.isStrong(p));
    return (strong.length ? strong : this.rungs).reduce((a, b) =>
      Math.abs(pitchOf(b) - pitch) < Math.abs(pitchOf(a) - pitch) ? b : a);
  }
}

/** Turns gesture patterns into notes, two half bars per bar. */
export function realize(halves: HalfPlan[], key: Key, rng: Rng): Bar[] {
  const bars: Bar[] = [];
  // Decided once, so a repeated bar comes out identical.
  const taste = rng.next();
  const slides = rng.chance(0.35);
  let melody: Pos | null = null;
  let previous: { event: RiffEvent; pos: Pos } | null = null;

  for (let h = 0; h < halves.length; h++) {
    const { voicing, chord, fresh } = halves[h];
    if (h % 2 === 0) bars.push([]);
    const bar = bars[bars.length - 1];
    const offset = (h % 2) * HALF;
    const ladder = new Ladder(voicing, melodyScale(chord, key));
    const top = voicing.notes[voicing.notes.length - 1];
    if (fresh || !melody) {
      melody = top;
      previous = null;
    }
    const gestures = withDownbeat(parsePattern(halves[h].pattern), fresh, h % 2 === 1);

    for (let i = 0; i < gestures.length; i++) {
      const { at } = gestures[i];
      const muted = gestures[i].token.endsWith('m');
      const token = muted ? gestures[i].token.slice(0, -1) : gestures[i].token;
      const until = gestures[i + 1]?.at ?? HALF;
      const length = until - at;
      const event: RiffEvent = { at: offset + at, dur: length, notes: [], role: 'chord' };
      const chordNotes = (notes: Pos[], ring = true) => notes.map((n): RiffNote => ({ ...n, ...(muted ? { muted } : ring && { ring }) }));
      let sung: Pos | null = null;

      if (token === 'r') {
        event.role = 'rest';
      } else if (token === 'x') {
        event.role = 'dead';
        event.notes = voicing.notes.slice(-3).map((n) => ({ string: n.string, fret: Math.max(1, n.fret), dead: true }));
      } else if (token === 'X') {
        event.role = 'dead';
        event.notes = [1, 2, 3, 4, 5, 6].map((string) => ({ string, fret: Math.max(1, voicing.lo), dead: true }));
      } else if (token === 'L') {
        event.notes = chordNotes(voicing.notes.slice(0, 2), false);
        melody = top;
      } else if (token === 'B') {
        event.notes = chordNotes([voicing.notes[0]]);
      } else if (token === 'F') {
        event.notes = chordNotes([alternateBass(voicing, chord)]);
      } else if (/[0-3]/.test(token)) {
        const n = voicing.notes.length;
        const index = n >= 4 ? [0, 1, n - 2, n - 1][+token] : [0, 1, 0, n - 1][+token];
        event.notes = chordNotes([voicing.notes[index]]);
        if (index === n - 1) melody = top;
      } else if ('SUCc'.includes(token)) {
        const full = token === 'S' || token === 'C';
        const chopped = token === 'C' || token === 'c';
        event.notes = chordNotes(full ? voicing.notes : voicing.notes.slice(-Math.min(3, voicing.notes.length - 1)), !chopped);
        event.staccato = chopped;
        melody = top;
        if (token === 'S' && slides && h % 8 === 0) event.grace = slideInto(event.notes);
      } else if (token === 'D' || token === 'd') {
        const pair = doubleStop(ladder, pitchOf(melody!), taste);
        event.notes = pair.map((n) => ({ ...n, ring: true }));
        event.role = 'melody';
        if (token === 'D') event.grace = hammerInto(pair, ladder);
        melody = pair[1];
      } else {
        const from: Pos = melody!;
        const legato = token === '^' || token === 'v';
        const dir = token === '+' || token === '^' ? 1 : -1;
        const sameString: Pos | null = legato && previous ? ladder.onString(previous.pos, dir) : null;
        let next: Pos = token === '=' ? ladder.settle(pitchOf(from)) : token === '<' ? ladder.step(pitchOf(from), -Math.min(5, ladder.rungsBelow(pitchOf(from)))) : sameString ?? ladder.step(pitchOf(from), dir);
        // Anything held long enough to be heard as a melody note has to sit well on the chord.
        const exposed = length >= STEP * 2 && !sameString;
        if (exposed && !ladder.isStrong(next)) {
          next = ladder.settle(pitchOf(next) + dir * 0.4);
          if (pitchOf(next) === pitchOf(from)) next = ladder.step(pitchOf(next), dir * 2);
        }
        if (legato && previous) connect(previous, next);
        event.notes = [{ ...next, ...(length >= STEP * 3 && { vibrato: true }) }];
        event.role = 'melody';
        sung = next;
        melody = next;
      }

      const top1: Pos | null = sung ?? (event.role === 'chord' && event.notes.length === 1 && !event.staccato ? event.notes[0] : null);
      previous = top1 ? { event, pos: top1 } : null;
      bar.push(event);
    }
  }
  bars.forEach(holdOver);
  return bars;
}

/** A new chord needs to announce itself. A chord on the barline may enter late; a passing chord may not. */
function withDownbeat(gestures: Gesture[], fresh: boolean, midBar: boolean): Gesture[] {
  if (!fresh) return gestures;
  const first = gestures[0];
  if (!first || first.at > 0) return [{ token: 'B', at: 0 }, ...gestures];
  if ('BSCL0123'.includes(first.token[0]) || (first.token === 'r' && !midBar)) return gestures;
  return [{ token: 'B', at: 0 }, ...gestures.slice(1)];
}

/** Stretches each event to the next one, so a half bar starting with "." keeps ringing. */
function holdOver(bar: Bar) {
  bar.forEach((e, i) => (e.dur = (bar[i + 1]?.at ?? BAR) - e.at));
}

function connect(previous: { event: RiffEvent; pos: Pos }, next: Pos) {
  const { event, pos } = previous;
  const gap = Math.abs(pos.fret - next.fret);
  if (pos.string !== next.string || gap === 0 || gap > 4 || event.dur > QUARTER) return;
  const note = event.notes.find((n) => n.string === pos.string);
  if (note) {
    note.to = 'hammer';
    delete note.vibrato;
  }
}

function alternateBass(v: Voicing, chord: Chord): Pos {
  const bass = v.notes[0];
  const fifth = mod12(chord.root + 7);
  if (!chordTones(chord).includes(fifth)) return bass;
  for (const string of [bass.string - 1, bass.string]) {
    for (let fret = Math.max(1, v.lo - 1); fret <= v.hi + 1; fret++) {
      const p = { string, fret };
      const below = v.notes.filter((n) => n.string < string);
      if (string >= 4 && mod12(pitchOf(p)) === fifth && isPlayableShape([p, ...below])) return p;
    }
  }
  return bass;
}

/** Two notes on neighbouring strings with the melody on top; 3rds, 4ths and 6ths only. */
function doubleStop(ladder: Ladder, pitch: number, taste: number): [Pos, Pos] {
  const pairs: [Pos, Pos][] = [];
  for (const low of ladder.rungs) {
    for (const high of ladder.rungs) {
      const gap = pitchOf(high) - pitchOf(low);
      if (low.string - high.string === 1 && gap >= 3 && gap <= 9 && gap !== 6 && ladder.isStrong(high) && Math.abs(low.fret - high.fret) <= 3) {
        pairs.push([low, high]);
      }
    }
  }
  if (!pairs.length) {
    const high = ladder.settle(pitch);
    return [ladder.step(pitchOf(high), -2), high];
  }
  const cost = ([low, high]: [Pos, Pos]) => {
    const gap = pitchOf(high) - pitchOf(low);
    const move = Math.abs(pitchOf(high) - pitch);
    return move + (move === 0 ? 1.5 : 0) + (gap === 5 ? 0 : 0.7) + (ladder.isStrong(low) ? 0 : 1.5) + ((taste * 97 * (low.string * 5 + low.fret * 3 + high.fret)) % 1) * 2;
  };
  return pairs.map((p) => [p, cost(p)] as const).reduce((a, b) => (b[1] < a[1] ? b : a))[0];
}

/** The neo-soul flick: one note of the pair is hammered from the scale note below it. */
function hammerInto(pair: [Pos, Pos], ladder: Ladder): RiffNote[] | undefined {
  for (const target of [pair[1], pair[0]]) {
    const from = ladder.onString(target, -1);
    if (!from || target.fret - from.fret > 3) continue;
    const other = pair.find((p) => p !== target)!;
    if (fingersFor([from, other]) > 4) continue;
    return [{ ...from, to: 'hammer' }];
  }
  return undefined;
}

function slideInto(notes: RiffNote[]): RiffNote[] | undefined {
  if (notes.some((n) => n.fret < 3)) return undefined;
  return notes.map(({ string, fret }) => ({ string, fret: fret - 2, to: 'slide' }));
}
