import type { Place } from '../store';
import type { Part } from './composition';

export interface Mix {
  parts: Partial<Record<Part, number>>; // 0..1 against the part's own level; a missing part is not even scheduled
  tone: number; // low-pass on the music, Hz
  dry: number;
  wet: number;
  wind?: number;
}

/** Loudness of each part at 1.0. */
export const LEVEL: Record<Part, number> = {
  lute: 0.2, ground: 0.17, broken: 0.1, viols: 0.034, recorder: 0.055, mbira: 0.13, mbiraLife: 0.13, glass: 0.07, tick: 0.045,
};
export const MAX_VOICES = 14; // the wind only blows where the music needs 13 or fewer

export const mixes: Record<Place, Mix> = {
  plaza: { parts: { lute: 0.4, viols: 0.5, recorder: 0.8, mbira: 0.5 }, tone: 1900, dry: 0.3, wet: 0.9, wind: 0.05 },
  entrance: { parts: { lute: 0.7, ground: 0.8, viols: 0.9, mbira: 0.7 }, tone: 620, dry: 0.35, wet: 1.3, wind: 0.012 },
  arena: { parts: { lute: 1, ground: 0.9, broken: 0.8, viols: 1, recorder: 0.9, mbira: 0.9 }, tone: 7500, dry: 0.85, wet: 0.8 },
  origins: { parts: { lute: 0.9, ground: 0.6, broken: 1, recorder: 1, mbira: 0.8 }, tone: 5200, dry: 0.85, wet: 0.75 },
  research: { parts: { lute: 0.6, ground: 0.9, viols: 1.2, mbira: 0.6 }, tone: 2600, dry: 0.8, wet: 0.75 },
  engines: { parts: { lute: 0.85, ground: 1, broken: 0.9, mbira: 0.9, tick: 1 }, tone: 6000, dry: 0.95, wet: 0.45 },
  observatory: { parts: { glass: 1, viols: 0.4 }, tone: 6500, dry: 0.5, wet: 1.3 },
  victories: { parts: { lute: 1, ground: 1, broken: 1, viols: 1.05, recorder: 1.2, mbira: 0.9 }, tone: 9000, dry: 0.9, wet: 0.65 },
  library: { parts: { lute: 1, ground: 0.75, broken: 0.7 }, tone: 4800, dry: 1, wet: 0.4 },
  life: { parts: { lute: 0.6, ground: 0.8, viols: 0.35, mbira: 1.35, mbiraLife: 1 }, tone: 7000, dry: 0.95, wet: 0.5 },
};
