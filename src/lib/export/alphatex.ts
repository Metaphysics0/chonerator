import { type Bar, BAR, HALF, QUARTER, type Riff, type RiffEvent, type RiffNote, STEP } from '../engine/types';
import { TUNINGS } from '../engine/tunings';
import { vibeOf } from '../engine/vibes';

interface Piece {
  dur: number;
  tuplet: 0 | 3 | 6;
}

/** Splits an event into durations a player can read, never hiding a beat boundary. */
export function splitDuration(at: number, dur: number, tupletBeats: Map<number, 3 | 6>): Piece[] {
  const out: Piece[] = [];
  let pos = at;
  const end = at + dur;
  while (pos < end) {
    const beat = Math.floor(pos / QUARTER) * QUARTER;
    const left = end - pos;
    const tuplet = tupletBeats.get(beat);
    let take: number;
    if (tuplet) {
      const room = Math.min(left, beat + QUARTER - pos);
      take = room >= QUARTER ? QUARTER : tuplet === 3 ? 320 : room >= 640 ? 640 : room >= 320 ? 320 : 160;
      out.push({ dur: take, tuplet: take === QUARTER ? 0 : tuplet });
    } else {
      const free = freeUntil(pos, end, tupletBeats) - pos;
      take = choices(pos).find((d) => d <= free)!;
      out.push({ dur: take, tuplet: 0 });
    }
    pos += take;
  }
  return out;
}

function freeUntil(pos: number, end: number, tupletBeats: Map<number, 3 | 6>): number {
  for (let b = Math.ceil((pos + 1) / QUARTER) * QUARTER; b < end; b += QUARTER) if (tupletBeats.has(b)) return b;
  return end;
}

function choices(pos: number): number[] {
  if (pos === 0) return [BAR, 2880, HALF, 1440, QUARTER, 720, 480, STEP];
  if (pos === HALF) return [HALF, 1440, QUARTER, 720, 480, STEP];
  if (pos === QUARTER) return [HALF, QUARTER, 720, 480, STEP];
  if (pos % QUARTER === 0) return [QUARTER, 720, 480, STEP];
  if (pos % QUARTER === 480) return pos % HALF === 480 ? [1440, QUARTER, 480, STEP] : [480, STEP];
  if (pos % QUARTER === STEP) return [720, 480, STEP];
  return [STEP];
}

const DURATION: Record<number, string> = {
  [BAR]: '1', 2880: '2 d', [HALF]: '2', 1440: '4 d', [QUARTER]: '4', 720: '8 d', 480: '8', [STEP]: '16',
};
/** Sextuplet lengths: written value at 6:4 (or 3:2). */
const TUPLET_DURATION: Record<number, string> = { 160: '16', 320: '8', 640: '4' };

function noteTex(n: RiffNote, tied: boolean, last: boolean, event: RiffEvent): string {
  const fx: string[] = [];
  if (n.ring) fx.push('lr');
  if (n.muted) fx.push('pm');
  if (n.vibrato) fx.push('v');
  if (n.harmonic) fx.push('nh');
  if (n.tap && !tied) fx.push('tt');
  if (event.staccato) fx.push('st');
  if (last && n.to === 'hammer') fx.push('h');
  if (last && n.to === 'slide') fx.push('sl');
  const fret = tied ? '-' : n.dead ? 'x' : String(n.fret);
  return `${fret}.${n.string}${fx.length ? `{${fx.join(' ')}}` : ''}`;
}

function barTex(bar: Bar, chordNames: Map<number, string>, dynamic?: string): string {
  const tupletBeats = new Map<number, 3 | 6>();
  for (const e of bar) {
    for (const t of [e.at, e.at + e.dur]) {
      if (t % STEP !== 0) tupletBeats.set(Math.floor(t / QUARTER) * QUARTER, 6);
    }
  }
  const beats: string[] = [];
  for (const e of bar) {
    if (e.grace?.length) beats.push(`(${e.grace.map((n) => noteTex(n, false, true, {} as RiffEvent)).join(' ')}).16{gr}`);
    const pieces = splitDuration(e.at, e.dur, tupletBeats);
    pieces.forEach((p, i) => {
      const [value, dotted] = (p.tuplet ? TUPLET_DURATION[p.dur] : DURATION[p.dur]).split(' ');
      const fx: string[] = [];
      if (dotted) fx.push('d');
      if (p.tuplet) fx.push(`tu ${p.tuplet}`);
      if (dynamic && beats.length === 0) fx.push(`dy ${dynamic}`);
      const name = i === 0 ? chordNames.get(e.at) : undefined;
      if (name) fx.push(`ch "${name}"`);
      const body = e.notes.length ? `(${e.notes.map((n) => noteTex(n, i > 0, i === pieces.length - 1, e)).join(' ')})` : 'r';
      beats.push(`${body}.${value}${fx.length ? `{${fx.join(' ')}}` : ''}`);
    });
  }
  return beats.join(' ');
}

const quote = (s: string) => `"${s.replace(/["\\]/g, '')}"`;

export function toAlphaTex(riff: Riff): string {
  const { params, key } = riff;
  const ks = key.name.replace(' ', '');
  const { song, artist } = vibeOf(params.vibe);
  const lines = [
    `\\title ${quote(riff.title)}`,
    `\\subtitle ${quote(`In the style of ${song} by ${artist}`)}`,
    `\\tempo ${params.tempo}`,
  ];
  riff.guitars.forEach((g, i) => {
    lines.push(
      `\\track ${quote(g.name)} ${quote(`Gtr ${i + 1}`)}`,
      '\\staff {score tabs}',
      `\\tuning (${TUNINGS[riff.tuning].tex})`,
      `\\instrument ${riff.program}`,
    );
    g.bars.forEach((bar, b) => {
      const meta: string[] = [];
      if (b === 0) meta.push('\\ts (4 4)', `\\ks ${ks}`);
      const section = b === riff.endingBar ? 'End' : riff.sections.length > 1 ? riff.sections.find((s) => s.bar === b)?.name : undefined;
      if (section) meta.push(`\\section ${quote(section)}`);
      const names = new Map(i === 0 ? riff.chords.filter((c) => c.bar === b).map((c) => [c.half * HALF, c.chord.name]) : []);
      lines.push(`${meta.join(' ')} ${barTex(bar, names, i === 0 ? 'mf' : 'mp')} |`.trim());
    });
  });
  return lines.join('\n');
}
