// The score as plain data: no Web Audio here, so it can be checked in Node.
// E minor that opens now and then to an A major chord (Dorian) and darkens to F (Phrygian). One bar = 12 ticks; every chord
// is held for three bars, about eight seconds, while the mbira keeps its own quicker circle of twelve inside each bar.

export type Part = 'pad' | 'bass' | 'pulse' | 'glass' | 'mbira' | 'mbiraHome';
export interface NoteEvent { part: Part; t: number; d: number; m: number; v: number } // seconds in the loop, seconds, MIDI note, 0..1
export type Token = [midi: number | null, ticks: number];
export type ChordName = 'Em9' | 'C7' | 'Am7' | 'Bm7' | 'G' | 'D9' | 'F7' | 'A';
export interface Section { name: string; signal: 0 | 1; chords: [ChordName, string][] } // signal: the far-off mbira gets through; each chord carries its glass line

export const TICKS = 12, BARS = 3;
export const TICK = 0.22;

export const chords: Record<ChordName, { bass: number; pad: [number, number, number]; lead: number[]; answer: number[]; high: number[] }> = {
  Em9: { bass: 40, pad: [55, 59, 66], lead: [52, 59, 64, 59], answer: [71, 64, 71, 66], high: [76, 71] },
  C7: { bass: 36, pad: [55, 59, 64], lead: [48, 55, 64, 55], answer: [67, 64, 71, 67], high: [76, 79] },
  Am7: { bass: 45, pad: [55, 60, 64], lead: [57, 60, 64, 60], answer: [69, 64, 72, 67], high: [76, 72] },
  Bm7: { bass: 35, pad: [54, 57, 62], lead: [54, 59, 62, 59], answer: [66, 62, 69, 66], high: [74, 78] },
  G: { bass: 43, pad: [55, 59, 62], lead: [55, 59, 62, 59], answer: [67, 62, 71, 67], high: [74, 79] },
  D9: { bass: 38, pad: [54, 57, 64], lead: [50, 57, 62, 57], answer: [66, 62, 69, 64], high: [74, 78] },
  F7: { bass: 41, pad: [57, 60, 64], lead: [53, 57, 60, 57], answer: [69, 64, 72, 69], high: [76, 72] },
  A: { bass: 45, pad: [52, 57, 61], lead: [57, 61, 64, 61], answer: [69, 64, 73, 69], high: [76, 73] },
};

export const sections: Section[] = [
  { name: 'Drift', signal: 0, chords: [['Em9', 'r:12 B4:9 F#5:15'], ['C7', 'r:6 E5:12 B4:18'], ['Am7', 'r:12 C5:6 E5:18'], ['Bm7', 'r:6 D5:9 A4:9 F#4:12']] },
  { name: 'Signal', signal: 1, chords: [['Em9', 'B4:6 F#5:12 E5:18'], ['G', 'r:6 D5:9 G5:21'], ['D9', 'r:6 A5:9 F#5:9 E5:12'], ['Am7', 'r:12 E5:9 C5:15']] },
  { name: 'Shadow', signal: 0, chords: [['Em9', 'r:18 F#5:18'], ['F7', 'r:6 C5:9 E5:21'], ['Em9', 'r:6 E5:9 F#5:9 B4:12'], ['F7', 'r:12 A4:9 C5:15']] },
  { name: 'Ridge', signal: 1, chords: [['A', 'C#5:9 E5:9 A5:18'], ['C7', 'G5:12 E5:6 B4:18'], ['G', 'r:6 B4:9 D5:9 G5:12'], ['D9', 'F#5:9 A5:9 E5:18']] },
  { name: 'Far', signal: 0, chords: [['Am7', 'r:18 E5:18'], ['C7', 'r:12 G5:24'], ['F7', 'r:18 A5:18'], ['Bm7', 'r:12 F#5:9 D5:15']] },
  { name: 'Return', signal: 1, chords: [['C7', 'r:6 E5:9 B4:9 G4:12'], ['D9', 'r:6 F#5:9 A5:21'], ['Em9', 'B4:6 F#5:12 B5:18'], ['Em9', 'r:12 E5:24']] },
];

const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function parse(line: string): Token[] {
  return line.split(' ').map((s) => {
    const x = /^(?:r|([A-G])(#?)(\d)):(\d+)$/.exec(s);
    if (!x) throw new Error(`Bad note "${s}"`);
    return [x[1] ? PC[x[1]] + (x[2] ? 1 : 0) + 12 * (Number(x[3]) + 1) : null, Number(x[4])];
  });
}

/** Flatten the score into time-sorted events. Long notes come first at equal times, so the voice limit never costs a pad. */
export function buildEvents(): { events: NoteEvent[]; length: number } {
  const events: NoteEvent[] = [];
  const span = TICKS * BARS;
  let start = 0; // ticks
  for (const s of sections) {
    s.chords.forEach(([name, glass], i) => {
      const c = chords[name];
      const add = (part: Part, at: number, ticks: number, m: number, v: number) => events.push({ part, t: (start + at) * TICK, d: ticks * TICK, m, v });
      const swell = 0.8 + 0.2 * Math.sin((Math.PI * (i + 0.5)) / s.chords.length);
      add('bass', 0, span, c.bass, 0.95);
      c.pad.forEach((m, k) => add('pad', 0, span, m, swell * [1, 0.9, 0.75][k]));
      let at = 0;
      for (const [m, n] of parse(glass)) { if (m !== null) add('glass', at, n, m, swell * (at === 0 ? 0.9 : 0.8)); at += n; }
      for (let b = 0; b < BARS; b++) {
        const o = b * TICKS;
        add('pulse', o, 6, c.bass, 1);
        add('pulse', o + 6, 6, c.bass, 0.5);
        // The lead circle turns by one key in the middle bar, so three bars never sound like one bar three times.
        const turn = b === 1 ? 1 : 0;
        for (let k = 0; k < 4; k++) add(s.signal ? 'mbira' : 'mbiraHome', o + k * 3, 3, c.lead[(k + turn * 2) % 4], k === 0 ? 1 : 0.8);
        [1, 4, 8, 10].forEach((t, k) => add('mbiraHome', o + t, 3, c.answer[(k + turn) % 4], 0.62));
        if (b !== 0) [5, 11].forEach((t, k) => add('mbiraHome', o + t, 3, c.high[k], 0.55));
      }
      start += span;
    });
  }
  events.sort((x, y) => x.t - y.t); // stable
  return { events, length: start * TICK };
}

/** How long a note sounds, in seconds, counting its release. Shared by the player and the voice-count check. */
export function ringTime(e: Pick<NoteEvent, 'part' | 'd'>): number {
  switch (e.part) {
    case 'pad': return e.d + 2;
    case 'bass': return e.d + 0.8;
    case 'pulse': return 0.7;
    case 'glass': return 3.6;
    case 'mbira': case 'mbiraHome': return 0.8;
  }
}
