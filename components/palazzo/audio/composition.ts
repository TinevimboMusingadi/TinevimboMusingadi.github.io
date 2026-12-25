// The piece itself, as plain data: no Web Audio here, so it can be checked in Node.
// D Dorian (a middle section leans to G Mixolydian), slow triple time. One bar = 12 ticks, so a beat is 4 ticks, and
// the mbira's groups of 3 ticks give four pulses against the dance's three beats.

export type Part = 'lute' | 'ground' | 'broken' | 'viols' | 'recorder' | 'mbira' | 'mbiraLife' | 'glass' | 'tick';
export interface NoteEvent { part: Part; t: number; d: number; m: number; v: number } // seconds in the loop, seconds, MIDI note, 0..1
export type Token = [midi: number | null, ticks: number];
type ChordName = 'Dm' | 'D' | 'F' | 'G' | 'Am' | 'A' | 'C';
export interface Section {
  name: string;
  chords: ChordName[];
  melody: string[];
  bass: string[];
  tenor: string[];
  alto: string[];
  recorder: 0 | 1; // recorder doubles the melody
  broken: 0 | 1; // broken chords on a second lute
  mbira: number[] | null; // layers sounding in each bar: 1 = thumbs, 2 = + answering hand, 3 = + high notes
}

export const TICKS = 12;
export const BPM = 69;
const TICK = 60 / BPM / 4;

const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function parse(bar: string): Token[] {
  return bar.split(' ').map((s) => {
    const x = /^(?:r|([A-G])(#?)(\d)):(\d+)$/.exec(s);
    if (!x) throw new Error(`Bad note "${s}"`);
    return [x[1] ? PC[x[1]] + (x[2] ? 1 : 0) + 12 * (Number(x[3]) + 1) : null, Number(x[4])];
  });
}
const held = (notes: string) => notes.split(' ').map((n) => `${n}:12`);

// The ground: eight bars that carry the opening, its division and the reprise.
const groundChords: ChordName[] = ['Dm', 'G', 'Am', 'C', 'F', 'G', 'A', 'Dm'];
const groundBass = ['D3:8 A2:4', 'G2:8 B2:4', 'A2:8 E3:4', 'C3:8 E3:4', 'F2:8 A2:4', 'B2:8 G2:4', 'A2:8 A2:4', 'D2:12'];
const groundTenor = held('A3 B3 C4 G3 A3 D4 A3 A3');
const groundAlto = held('F4 G4 E4 E4 F4 G4 E4 F4');

export const sections: Section[] = [
  {
    name: 'Ground', chords: groundChords, bass: groundBass, tenor: groundTenor, alto: groundAlto, recorder: 0, broken: 0, mbira: null,
    melody: ['A4:6 B4:2 C5:4', 'B4:6 A4:2 G4:4', 'A4:4 C5:4 E5:4', 'E5:6 D5:2 C5:4', 'F5:6 E5:2 C5:2 D5:2', 'B4:4 G4:4 D5:4', 'E5:4 D5:4 C#5:4', 'D5:8 A4:4'],
  },
  {
    name: 'Division', chords: groundChords, bass: groundBass, tenor: groundTenor, alto: groundAlto, recorder: 0, broken: 0, mbira: null,
    melody: ['D5:2 C5:2 A4:2 B4:2 C5:2 A4:2', 'B4:2 C5:2 D5:2 B4:2 G4:2 A4:2', 'C5:3 B4:1 A4:2 C5:2 E5:2 G5:2', 'G5:3 F5:1 E5:2 D5:2 C5:2 E5:2', 'A5:3 G5:1 F5:2 E5:2 C5:2 A4:2', 'B4:2 D5:2 G5:3 F5:1 D5:2 B4:2', 'C#5:2 E5:2 D5:4 C#5:3 B4:1', 'D5:12'],
  },
  {
    name: 'Air in G', chords: ['G', 'F', 'C', 'G', 'Am', 'C', 'D', 'G'], recorder: 1, broken: 1, mbira: null,
    bass: ['G2:8 B2:4', 'F2:8 A2:4', 'C3:8 G2:4', 'G2:8 D3:4', 'A2:8 E3:4', 'C3:8 G2:4', 'D3:12', 'G2:12'],
    tenor: held('B3 A3 G3 B3 C4 C4 A3 B3'),
    alto: held('D4 F4 E4 G4 E4 E4 D4 D4'),
    melody: ['D5:6 E5:2 D5:4', 'C5:4 A4:4 F4:4', 'G4:4 C5:4 E5:4', 'D5:8 B4:4', 'E5:6 F5:2 G5:4', 'G5:4 E5:4 D5:2 C5:2', 'A4:4 G4:4 F#4:4', 'G4:12'],
  },
  {
    name: 'Mbira', chords: ['Dm', 'F', 'C', 'G', 'Dm', 'F', 'C', 'G', 'Dm', 'F', 'C', 'A'], recorder: 0, broken: 0,
    mbira: [1, 1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3],
    bass: ['D3:6 A2:6', 'F2:6 C3:6', 'C3:6 G2:6', 'G2:6 D3:6', 'D3:6 A2:6', 'F2:6 C3:6', 'C3:6 G2:6', 'G2:6 D3:6', 'D3:6 A2:6', 'F2:6 C3:6', 'C3:6 G2:6', 'A2:6 E3:6'],
    tenor: ['r:12', 'r:12', 'r:12', 'r:12', ...held('A3 A3 G3 B3 A3 A3 G3 A3')],
    alto: ['r:12', 'r:12', 'r:12', 'r:12', ...held('F4 F4 E4 D4 F4 F4 E4 E4')],
    melody: ['r:12', 'r:12', 'r:12', 'r:12', 'A4:8 r:4', 'C5:8 A4:4', 'G4:8 E4:4', 'G4:4 B4:4 D5:4', 'F5:6 E5:2 C5:4', 'F5:4 C5:4 E5:4', 'E5:8 G5:4', 'A4:4 C#5:4 E5:4'],
  },
  {
    name: 'Reprise', chords: groundChords, bass: groundBass, tenor: groundTenor, alto: groundAlto, recorder: 1, broken: 1, mbira: null,
    melody: ['D5:6 B4:2 C5:4', 'D5:4 B4:4 G4:4', 'A4:2 B4:2 C5:4 E5:4', 'G5:6 E5:2 C5:4', 'A5:6 G5:2 E5:4', 'D5:4 G5:4 D5:4', 'E5:4 D5:4 C#5:4', 'D5:12'],
  },
  {
    name: 'Coda', chords: ['G', 'C', 'A', 'D'], recorder: 0, broken: 1, mbira: null,
    bass: ['G2:8 B2:4', 'C3:8 E3:4', 'A2:12', 'D2:12'],
    tenor: held('B3 G3 A3 A3'), alto: held('D4 E4 E4 F#4'),
    melody: ['B4:6 C5:2 D5:4', 'E5:6 D5:2 C5:4', 'E4:4 A4:4 C#5:4', 'D5:12'],
  },
];

// Interlocking mbira hands. Thumbs land on ticks 0 3 6 9, the answering hand on 1 4 7 10, high notes on 5 and 11.
const hands: Record<ChordName, { k: number[]; a: number[]; h: number[] }> = {
  Dm: { k: [50, 57, 62, 57], a: [65, 62, 69, 65], h: [74, 77] },
  D: { k: [50, 57, 62, 66], a: [69, 66, 69, 74], h: [74, 78] },
  F: { k: [53, 60, 65, 60], a: [69, 65, 72, 69], h: [77, 72] },
  G: { k: [55, 59, 62, 59], a: [67, 62, 71, 67], h: [74, 71] },
  Am: { k: [57, 60, 64, 60], a: [69, 64, 72, 69], h: [76, 72] },
  A: { k: [57, 61, 64, 61], a: [69, 64, 73, 69], h: [76, 73] },
  C: { k: [48, 55, 60, 64], a: [67, 64, 67, 72], h: [76, 72] },
};

/** Flatten the score into time-sorted events. Section endings broaden slightly, like players breathing at a cadence. */
export function buildEvents(): { events: NoteEvent[]; length: number } {
  const events: NoteEvent[] = [];
  let barStart = 0;
  for (const s of sections) {
    const last = s.chords.length - 1;
    s.chords.forEach((chord, b) => {
      const tick = TICK * (b === last ? 1.07 : b === last - 1 ? 1.03 : 1);
      const add = (part: Part, at: number, ticks: number, m: number, v: number) =>
        events.push({ part, t: barStart + at * tick, d: ticks * tick, m, v });
      const line = (part: Part, bar: string, v: number, transpose = 0) => {
        let at = 0;
        for (const [m, n] of parse(bar)) {
          if (m !== null) add(part, at, n, m + transpose, v * (at === 0 ? 1 : at % 4 === 0 ? 0.88 : 0.76));
          at += n;
        }
      };
      const arch = 0.84 + 0.16 * Math.sin((Math.PI * (b + 0.5)) / (last + 1)); // each section swells and settles
      line('lute', s.melody[b], arch);
      line('ground', s.bass[b], 0.9);
      line('viols', s.bass[b], 0.9 * arch);
      line('viols', s.tenor[b], 0.7 * arch);
      line('viols', s.alto[b], 0.62 * arch);
      if (s.recorder) line('recorder', s.melody[b], arch);

      const { k, a, h } = hands[chord];
      if (b === last && !s.mbira) k.slice(1).forEach((m, i) => add('broken', 0.25 + i * 0.3, 8, m, 0.6)); // rolled closing chord
      else if (s.broken) [k[1], k[2], a[0], k[2]].forEach((m, i) => add('broken', [2, 4, 6, 10][i], 2, m, 0.55));

      const layers = s.mbira ? s.mbira[b] : 1;
      const mb: Part = s.mbira ? 'mbira' : 'mbiraLife';
      k.forEach((m, i) => add(mb, i * 3, 3, m, i === 0 ? 1 : 0.8));
      a.forEach((m, i) => { if (layers > 1 || i % 2) add(mb, 1 + i * 3, 3, m, 0.68); });
      if (layers > 2) h.forEach((m, i) => add(mb, 5 + i * 6, 3, m, 0.6));

      const top = parse(s.melody[b])[0][0] ?? h[0];
      add('glass', 0, 12, top + 12, 0.9);
      add('glass', 6, 12, k[2] + 12, 0.55);
      for (let i = 0; i < 6; i++) add('tick', i * 2, 1, i % 2 ? 1 : 0, i % 2 ? 0.45 : i === 0 ? 1 : 0.75);
      barStart += tick * TICKS;
    });
  }
  events.sort((x, y) => x.t - y.t);
  return { events, length: barStart };
}

/** How long a note stays audible, in seconds, counting its release. Shared by the player and the voice-count check. */
export function ringTime(e: Pick<NoteEvent, 'part' | 'd'>): number {
  switch (e.part) {
    case 'lute': return Math.min(e.d + 0.4, 2.2);
    case 'ground': return Math.min(e.d, 2.2);
    case 'broken': return Math.min(e.d + 0.35, 1.8);
    case 'viols': return e.d + 0.3;
    case 'recorder': return e.d;
    case 'mbira': case 'mbiraLife': return 0.62;
    case 'glass': return 3;
    case 'tick': return 0.06;
  }
}
