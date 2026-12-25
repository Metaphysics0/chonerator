import { type Gesture, parsePattern } from './patterns';
import { type Rng } from './rng';
import { sweepShape } from './sweep';
import { type Chord, type Key, type MelodyScale, chordTones, inKey, melodyScale, mod12 } from './theory';
import { type Bar, BAR, HALF, QUARTER, type RiffEvent, type RiffNote, STEP } from './types';
import { type Tuning } from './tunings';
import { MAX_FRET, type Pos, type Voicing, fingersFor, isPlayableShape, pitchOf } from './voicings';

export interface HalfPlan {
  pattern: string;
  chord: Chord;
  voicing: Voicing;
  /** True when a new chord starts here. */
  fresh: boolean;
  /** The part floats over the chords, so it need not announce each new one. */
  free?: boolean;
}

/** Habits of a part that its patterns rely on. */
export interface Touch {
  /** Let open strings into the melody. */
  open?: boolean;
  /** The string the single-string voice lives on. */
  line?: number;
}

/** Natural harmonics: fret touched, and how far above the open string it sounds. */
const HARMONICS: [number, number][] = [[12, 12], [7, 19], [5, 24]];
/** What a note sounds like, harmonics included. */
export const soundOf = (n: RiffNote, tuning: Tuning) =>
  n.harmonic ? tuning[n.string] + HARMONICS.find(([f]) => f === n.fret)![1] : pitchOf(n, tuning);

/** Notes the fretting hand can reach on the top strings without leaving the chord's position. */
class Ladder {
  readonly rungs: Pos[];
  readonly lo: number;
  readonly hi: number;
  private readonly inner: Pos[];
  /** Every scale note under the hand, across all strings. */
  private readonly box: Pos[];
  private readonly line: number;
  constructor(readonly v: Voicing, readonly scale: MelodyScale, readonly tuning: Tuning, { open = false, line = 3 }: Touch = {}) {
    this.line = line;
    this.lo = Math.max(1, v.hi - 4);
    this.hi = Math.min(MAX_FRET, Math.max(v.lo + 4, v.hi + 1));
    const byPitch = new Map<number, Pos>();
    for (const string of [3, 2, 1]) {
      for (let fret = this.lo; fret <= this.hi; fret++) this.add(byPitch, { string, fret });
      if (this.lo <= 2 || open) this.add(byPitch, { string, fret: 0 });
    }
    this.rungs = this.sort([...byPitch.values()]);
    const below = new Map<number, Pos>();
    const [bass, top] = [v.notes[0].string, v.notes[v.notes.length - 1].string];
    for (let string = Math.min(5, bass); string > Math.max(1, top); string--) {
      for (let fret = Math.max(1, v.lo - 1); fret <= v.hi + 1; fret++) this.add(below, { string, fret });
    }
    this.inner = this.sort([...below.values()]);
    const wide = new Map<number, Pos>();
    for (let string = 1; string < tuning.length; string++) {
      for (let fret = Math.max(1, v.lo - 1); fret <= Math.min(MAX_FRET, v.lo + 4); fret++) this.add(wide, { string, fret });
    }
    this.box = this.sort([...wide.values()]);
  }
  private sort(xs: Pos[]) {
    return xs.sort((a, b) => this.pitch(a) - this.pitch(b));
  }
  pitch(p: Pos) {
    return pitchOf(p, this.tuning);
  }
  /** Walks the voice between the bass and the melody. */
  innerStep(from: Pos, steps: number): Pos {
    if (!this.inner.length) return from;
    let i = this.inner.findIndex((p) => this.pitch(p) >= this.pitch(from));
    if (i < 0) i = this.inner.length - 1;
    const j = i + steps;
    return this.inner[j < 0 || j >= this.inner.length ? Math.max(0, Math.min(this.inner.length - 1, i - steps)) : j];
  }
  /** A ringing open string next to the hand's last note, if one fits the chord. */
  openString(near: number, skip = 0): Pos | null {
    const away = (s: number) => Math.abs(s - near + 1);
    const fits = [1, 2, 3, 4].filter((s) => s !== near && this.scale.all.has(mod12(this.tuning[s]))).sort((a, b) => away(a) - away(b));
    return fits.length ? { string: fits[Math.min(skip, fits.length - 1)], fret: 0 } : null;
  }
  /** Next scale note up or down, whichever string it is on. */
  run(from: Pos, dir: 1 | -1): Pos {
    const seek = (d: number) => (d > 0 ? this.box.find((p) => this.pitch(p) > this.pitch(from)) : this.box.findLast((p) => this.pitch(p) < this.pitch(from)));
    return seek(dir) ?? seek(-dir) ?? from;
  }
  /** A chord tone on the neighbouring string, the way a sweep crosses strings. */
  cross(from: Pos, dir: 1 | -1): Pos {
    const mid = this.v.lo + 1.5;
    const there = this.box.filter((p) => p.string === from.string - dir && this.isStrong(p) && (this.pitch(p) - this.pitch(from)) * dir > 0);
    return there.length ? there.reduce((a, b) => (Math.abs(b.fret - mid) < Math.abs(a.fret - mid) ? b : a)) : this.run(from, dir);
  }
  /** A chord tone about an octave up, on the top two strings. */
  leap(from: Pos): Pos | null {
    const goal = this.pitch(from) + 14;
    const spots: Pos[] = [];
    for (const string of [1, 2]) for (let fret = Math.max(1, this.v.lo - 1); fret <= Math.min(MAX_FRET, this.v.lo + 6); fret++) spots.push({ string, fret });
    const cost = (p: Pos) => Math.abs(this.pitch(p) - goal) + Math.max(0, p.fret - this.v.hi) * 0.7;
    const good = spots.filter((p) => this.isStrong(p) && this.pitch(p) >= this.pitch(from) + 5);
    return good.length ? good.reduce((a, b) => (cost(b) < cost(a) ? b : a)) : null;
  }
  /** Where the picking hand can tap the bass string: an octave up, or a fifth if the neck runs out. */
  bassTap(): Pos | null {
    const { string, fret } = this.v.notes[0];
    const up = [12, 7].find((d) => fret + d <= MAX_FRET && this.scale.all.has(mod12(this.tuning[string] + fret + d)));
    return up ? { string, fret: fret + up } : null;
  }
  /** Walks along one string, turning back at either end of the neck. */
  along(from: Pos, dir: -1 | 0 | 1): Pos {
    const fits = (fret: number, set: Set<number>) => fret >= 2 && fret <= 14 && set.has(mod12(this.tuning[this.line] + fret));
    const seek = (d: number) => {
      for (const set of [this.scale.strong, this.scale.all]) for (let n = 1; n <= 4; n++) if (fits(from.fret + d * n, set)) return from.fret + d * n;
      return null;
    };
    if (dir === 0) {
      for (let n = 0; n <= 6; n++) for (const fret of [from.fret + n, from.fret - n]) if (fits(fret, this.scale.strong)) return { string: this.line, fret };
      return from;
    }
    return { string: this.line, fret: seek(dir) ?? seek(-dir) ?? from.fret };
  }
  /** Harmonics that belong to the chord, nearest the hand first. */
  harmonics(): Pos[] {
    const mid = (this.v.lo + this.v.hi) / 2;
    return HARMONICS.flatMap(([fret, up]) => [1, 2, 3, 4].map((string) => ({ string, fret, pc: mod12(this.tuning[string] + up) })))
      .filter((h) => this.scale.strong.has(h.pc))
      .sort((a, b) => Math.abs(a.fret - mid) - Math.abs(b.fret - mid) || a.string - b.string)
      .map(({ string, fret }) => ({ string, fret }));
  }
  /** Tap target: a strong note a wide reach above on the same string. */
  tap(from: Pos): Pos | null {
    for (const d of [7, 5, 8, 9, 6]) {
      const fret = from.fret + d;
      if (fret <= MAX_FRET && this.scale.strong.has(mod12(this.tuning[from.string] + fret))) return { string: from.string, fret };
    }
    return null;
  }
  private add(map: Map<number, Pos>, p: Pos) {
    if (this.scale.all.has(mod12(this.pitch(p)))) map.set(this.pitch(p), p);
  }
  isStrong(p: Pos) {
    return this.scale.strong.has(mod12(this.pitch(p)));
  }
  /** Moves `steps` rungs from `pitch`, turning back at either end of the reachable range. */
  step(pitch: number, steps: number): Pos {
    let i = this.rungs.findIndex((p) => this.pitch(p) >= pitch);
    if (i < 0) i = this.rungs.length - 1;
    const exact = this.pitch(this.rungs[i]) === pitch;
    let j = i + steps + (!exact && steps > 0 ? -1 : 0);
    if (j < 0 || j >= this.rungs.length) j = i - steps;
    return this.rungs[Math.min(this.rungs.length - 1, Math.max(0, j))];
  }
  /** Next scale note on the same string, for a hammer-on or pull-off. */
  onString(from: Pos, dir: 1 | -1, reach = 0): Pos | null {
    for (let d = 1; d <= 4 + reach; d++) {
      const fret = from.fret + dir * d;
      const reachable = (fret >= Math.min(this.lo, this.v.lo) - reach && fret <= Math.min(MAX_FRET, this.hi + reach)) || (fret === 0 && from.fret <= 4);
      if (fret >= 0 && reachable && this.scale.all.has(mod12(this.tuning[from.string] + fret))) {
        return { string: from.string, fret };
      }
    }
    return null;
  }
  rungsBelow(pitch: number): number {
    return this.rungs.filter((p) => this.pitch(p) < pitch).length;
  }
  settle(pitch: number): Pos {
    const strong = this.rungs.filter((p) => this.isStrong(p));
    return (strong.length ? strong : this.rungs).reduce((a, b) =>
      Math.abs(this.pitch(b) - pitch) < Math.abs(this.pitch(a) - pitch) ? b : a);
  }
}

/** Turns gesture patterns into notes, two half bars per bar. */
export function realize(halves: HalfPlan[], key: Key, tuning: Tuning, touch: Touch, rng: Rng): Bar[] {
  const heard = (p: Pos) => pitchOf(p, tuning);
  const bars: Bar[] = [];
  // Decided once, so a repeated bar comes out identical.
  const taste = rng.next();
  const slides = rng.chance(0.35);
  let melody: Pos | null = null;
  let previous: { event: RiffEvent; pos: Pos } | null = null;
  let tapped: Pos | null = null;
  let walker: Pos | null = null;
  let swept: Pos[] | null = null;
  let struck: RiffNote[] = [];
  let bassTap: RiffNote | null = null;
  let chimes = 0;

  for (let h = 0; h < halves.length; h++) {
    const { voicing, chord, fresh, free } = halves[h];
    if (h % 2 === 0) bars.push([]);
    const bar = bars[bars.length - 1];
    const offset = (h % 2) * HALF;
    const ladder = new Ladder(voicing, melodyScale(chord, key), tuning, touch);
    if (fresh || !swept) swept = sweepShape(chord, key, tuning, swept ? Math.min(...swept.map((n) => n.fret)) : voicing.lo);
    const top = voicing.notes[voicing.notes.length - 1];
    let inner: Pos = voicing.notes[1];
    if (!melody || (fresh && !free)) {
      melody = top;
      previous = null;
    }
    const gestures = withDownbeat(parsePattern(halves[h].pattern), fresh && !free, h % 2 === 1);

    for (let i = 0; i < gestures.length; i++) {
      const { at } = gestures[i];
      const muted = gestures[i].token.endsWith('m');
      const whole = muted ? gestures[i].token.slice(0, -1) : gestures[i].token;
      const pinched = whole.length > 1 && whole[0] === 'b';
      const token = pinched ? whole.slice(1) : whole;
      const until = gestures[i + 1]?.at ?? HALF;
      const length = until - at;
      const event: RiffEvent = { at: offset + at, dur: length, notes: [], role: 'chord' };
      const chordNotes = (notes: Pos[], ring = true) => notes.map((n): RiffNote => ({ ...n, ...(muted ? { muted } : ring && { ring }) }));
      let sung: Pos | null = null;
      const pullTo: Pos | null = tapped;
      tapped = null;

      if (token === 'r') {
        event.role = 'rest';
      } else if (token === 'x') {
        event.role = 'dead';
        event.notes = voicing.notes.slice(-3).map((n) => ({ string: n.string, fret: Math.max(1, n.fret), dead: true }));
      } else if (token === 'X') {
        event.role = 'dead';
        event.notes = tuning.slice(1).map((_, i) => i + 1).map((string) => ({ string, fret: Math.max(1, voicing.lo), dead: true }));
      } else if (token === 'L') {
        event.notes = chordNotes(voicing.notes.slice(0, 2), false);
        melody = top;
      } else if (token === 'B') {
        event.notes = chordNotes([voicing.notes[0]]);
      } else if (token === 'F') {
        event.notes = chordNotes([alternateBass(voicing, chord, tuning)]);
      } else if (/^[0-3]$/.test(token)) {
        const n = voicing.notes.length;
        const index = n >= 4 ? [0, 1, n - 2, n - 1][+token] : [0, 1, 1, n - 1][+token];
        event.notes = chordNotes([voicing.notes[index]]);
        sung = voicing.notes[index];
        if (index === n - 1) melody = top;
      } else if (token[0] === 'i') {
        inner = ladder.innerStep(inner, token === 'i+' ? 1 : token === 'i-' ? -1 : 0);
        event.notes = chordNotes([inner], false);
      } else if (token[0] === 's') {
        const start = { string: touch.line ?? 3, fret: token === 's0' ? Math.min(voicing.lo, 5) : voicing.lo + 2 };
        const next: Pos = walker && /[+-]/.test(token) ? ladder.along(walker, token === 's+' ? 1 : -1) : ladder.along((token === 's' && walker) || start, 0);
        if (previous) connect(previous, next, 'slide', 5);
        walker = next;
        event.notes = chordNotes([next]);
        event.role = 'melody';
      } else if (token === 'p' && previous && previous.pos.fret > 0 && inKey(tuning[previous.pos.string], key)) {
        const link = previous.event.notes.find((n) => n.string === previous!.pos.string);
        if (link) link.to = 'hammer';
        event.notes = chordNotes([{ string: previous.pos.string, fret: 0 }]);
        event.role = 'melody';
      } else if (token === ',') {
        event.notes = (struck.length ? struck : [top as RiffNote]).map(({ string, fret, dead }) => ({ string, fret, ...(dead && { dead }) }));
        event.role = 'melody';
      } else if (token[0] === 'a') {
        const next: Pos = swept[+token[1]];
        if (previous) connect(previous, next, next.fret < previous.pos.fret ? 'slide' : 'hammer', 4);
        event.notes = chordNotes([next], false);
      } else if (token === 'P') {
        event.notes = chordNotes([swept[0], swept[2], swept[3]], false);
      } else if (token[0] === 'n') {
        const from: Pos = previous?.pos ?? melody!;
        const next = token[1] === '>' ? ladder.cross(from, -1) : token[1] === '<' ? ladder.cross(from, 1) : ladder.run(from, token[1] === '-' ? -1 : 1);
        if (previous) connect(previous, next, 'hammer', 4);
        event.notes = [{ ...next }];
        event.role = 'melody';
        sung = melody = next;
      } else if (token === 'j') {
        const next = ladder.leap(previous?.pos ?? voicing.notes[1]) ?? top;
        event.notes = chordNotes([next]);
        melody = next;
      } else if (token === 'T' && ladder.bassTap()) {
        event.notes = [{ ...ladder.bassTap()!, tap: true }];
      } else if (token === 'Q') {
        event.notes = widePair(ladder, heard(melody!)).map((n) => (n.dead ? n : { ...n, ...(!muted && { ring: true }) }));
        melody = event.notes[2];
        event.role = 'melody';
      } else if (token === 'o' || token === 'O') {
        const string = ladder.openString(walker?.string ?? previous?.pos.string ?? top.string, token === 'O' ? 1 : 0);
        event.notes = chordNotes([string ?? top]);
      } else if (token === 'H') {
        const choices = ladder.harmonics().slice(0, 4);
        const pick = choices[chimes++ % Math.max(1, choices.length)];
        event.notes = pick ? [{ ...pick, harmonic: true, ring: true }] : chordNotes([top]);
      } else if (token === 't' && previous && ladder.tap(previous.pos)) {
        tapped = previous.pos;
        sung = ladder.tap(previous.pos)!;
        event.notes = [{ ...sung, tap: true }];
        event.role = 'melody';
      } else if ('SUCc'.includes(token)) {
        const full = token === 'S' || token === 'C';
        const chopped = token === 'C' || token === 'c';
        event.notes = chordNotes(full ? voicing.notes : voicing.notes.slice(-Math.min(3, voicing.notes.length - 1)), !chopped);
        event.staccato = chopped;
        melody = top;
        if (token === 'S' && slides && h % 8 === 0) event.grace = slideInto(event.notes);
      } else if (token === 'D' || token === 'd') {
        const pair = doubleStop(ladder, heard(melody!), taste);
        event.notes = pair.map((n) => ({ ...n, ring: true }));
        event.role = 'melody';
        if (token === 'D') event.grace = hammerInto(pair, ladder);
        melody = pair[1];
      } else {
        const from: Pos = melody!;
        const slide = token === '/' || token === '\\';
        const legato = token === '^' || token === 'v' || slide;
        const dir = '+^/t'.includes(token) ? 1 : -1;
        const back: Pos | null = token === 'v' ? pullTo : null;
        const sameString: Pos | null = back ?? (legato && previous ? ladder.onString(previous.pos, dir, slide ? 2 : 0) : null);
        let next: Pos = token === '=' ? ladder.settle(heard(from))
          : token === '<' ? ladder.step(heard(from), -Math.min(5, ladder.rungsBelow(heard(from))))
          : sameString ?? ladder.step(heard(from), dir);
        // Anything held long enough to be heard as a melody note has to sit well on the chord.
        const exposed = length >= STEP * 2 && !sameString;
        if (exposed && !ladder.isStrong(next)) {
          next = ladder.settle(heard(next) + dir * 0.4);
          if (heard(next) === heard(from)) next = ladder.step(heard(next), dir * 2);
        }
        if (legato && previous) connect(previous, next, slide ? 'slide' : 'hammer', back ? 9 : slide ? 6 : 4);
        event.notes = [{ ...next, ...(length >= STEP * 3 && { vibrato: true }) }];
        event.role = 'melody';
        sung = next;
        melody = next;
      }

      if (pinched && event.notes.length) {
        const bass = voicing.notes[0];
        const held = event.notes.filter((n) => n.string !== bass.string);
        // The bass only joins in when the hand can hold both.
        if (held.length && isPlayableShape([bass, ...held])) event.notes = [{ ...bass, ...(muted ? { muted } : { ring: true }) }, ...held];
      }
      const top1: Pos | null = sung ?? (event.role !== 'rest' && event.role !== 'dead' && event.notes.length === 1 && !event.staccato ? event.notes[0] : null);
      previous = top1 ? { event, pos: top1 } : null;
      // A tapped bass note is pulled off to whatever the fretting hand holds on that string next.
      if (bassTap && event.notes.some((n) => n.string === bassTap!.string && n.fret !== bassTap!.fret && !n.dead)) bassTap.to = 'hammer';
      bassTap = token === 'T' && event.notes[0]?.tap ? event.notes[0] : null;
      if (event.notes.length && event.role !== 'dead') struck = event.notes;
      bar.push(event);
    }
  }
  bars.forEach(holdOver);
  return mendLinks(bars);
}

/** Drops hammer-ons and slides that do not lead to another fret on the same string. */
export function mendLinks(bars: Bar[]): Bar[] {
  const next = new Map<RiffEvent, RiffEvent>();
  bars.flat().forEach((e, i, all) => next.set(e, all[i + 1]));
  return bars.map((bar) => {
    const stray = (e: RiffEvent, n: RiffNote) => n.to && !next.get(e)?.notes.some((x) => x.string === n.string && x.fret !== n.fret && !x.dead);
    if (!bar.some((e) => e.notes.some((n) => stray(e, n)))) return bar;
    return bar.map((e) => ({ ...e, notes: e.notes.map((n) => (stray(e, n) ? { ...n, to: undefined } : n)) }));
  });
}

/** A new chord needs to announce itself. A chord on the barline may enter late; a passing chord may not. */
function withDownbeat(gestures: Gesture[], fresh: boolean, midBar: boolean): Gesture[] {
  if (!fresh) return gestures;
  const first = gestures[0];
  if (!first || first.at > 0) return [{ token: 'B', at: 0 }, ...gestures];
  if ('BSCL0123bsaPQ'.includes(first.token[0]) || (first.token === 'r' && !midBar)) return gestures;
  return [{ token: 'B', at: 0 }, ...gestures.slice(1)];
}

/** Stretches each event to the next one, so a half bar starting with "." keeps ringing. */
function holdOver(bar: Bar) {
  if (!bar.length || bar[0].at > 0) bar.unshift({ at: 0, dur: 0, notes: [], role: 'rest' });
  bar.forEach((e, i) => (e.dur = (bar[i + 1]?.at ?? BAR) - e.at));
}

function connect(previous: { event: RiffEvent; pos: Pos }, next: Pos, how: 'hammer' | 'slide', reach: number) {
  const { event, pos } = previous;
  const gap = Math.abs(pos.fret - next.fret);
  if (pos.string !== next.string || gap === 0 || gap > reach || event.dur > QUARTER || (how === 'slide' && next.fret * pos.fret === 0)) return;
  const note = event.notes.find((n) => n.string === pos.string);
  if (note) {
    note.to = how;
    delete note.vibrato;
  }
}

function alternateBass(v: Voicing, chord: Chord, tuning: Tuning): Pos {
  const bass = v.notes[0];
  const fifth = mod12(chord.root + 7);
  if (!chordTones(chord).includes(fifth)) return bass;
  for (const string of [bass.string - 1, bass.string]) {
    for (let fret = Math.max(1, v.lo - 1); fret <= v.hi + 1; fret++) {
      const p = { string, fret };
      const below = v.notes.filter((n) => n.string < string);
      if (string >= 4 && mod12(pitchOf(p, tuning)) === fifth && isPlayableShape([p, ...below])) return p;
    }
  }
  return bass;
}

/** Two notes on neighbouring strings with the melody on top; 3rds, 4ths and 6ths only. */
function doubleStop(ladder: Ladder, pitch: number, taste: number): [Pos, Pos] {
  const pairs: [Pos, Pos][] = [];
  for (const low of ladder.rungs) {
    for (const high of ladder.rungs) {
      const gap = ladder.pitch(high) - ladder.pitch(low);
      if (low.string - high.string === 1 && gap >= 3 && gap <= 9 && gap !== 6 && ladder.isStrong(high) && Math.abs(low.fret - high.fret) <= 3) {
        pairs.push([low, high]);
      }
    }
  }
  if (!pairs.length) {
    const high = ladder.settle(pitch);
    return [ladder.step(ladder.pitch(high), -2), high];
  }
  const cost = ([low, high]: [Pos, Pos]) => {
    const gap = ladder.pitch(high) - ladder.pitch(low);
    const move = Math.abs(ladder.pitch(high) - pitch);
    return move * 1.3 + (move === 0 ? 1 : 0) + (gap === 5 ? 0 : 0.7) + (ladder.isStrong(low) ? 0 : 1.5) + ((taste * 97 * (low.string * 5 + low.fret * 3 + high.fret)) % 1) * 1.2;
  };
  return pairs.map((p) => [p, cost(p)] as const).reduce((a, b) => (b[1] < a[1] ? b : a))[0];
}

/** A sixth or seventh on two strings with the one between them muted, near the melody. */
function widePair(ladder: Ladder, pitch: number): RiffNote[] {
  let best: { cost: number; notes: [Pos, Pos] } | null = null;
  for (const low of ladder.rungs) for (const high of ladder.rungs) {
    const gap = ladder.pitch(high) - ladder.pitch(low);
    if (low.string - high.string !== 2 || gap < 7 || gap > 11 || !low.fret || !high.fret || Math.abs(low.fret - high.fret) > 3) continue;
    const cost = Math.abs(ladder.pitch(high) - pitch) + (ladder.isStrong(high) ? 0 : 3) + (ladder.isStrong(low) ? 0 : 1.5);
    if (!best || cost < best.cost) best = { cost, notes: [low, high] };
  }
  if (!best) return ladder.v.notes.slice(-3).map((n) => ({ ...n }));
  const [low, high] = best.notes;
  return [low, { string: high.string + 1, fret: Math.min(low.fret, high.fret), dead: true }, high];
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
