import type { Place } from '../world';
import type { Part } from './composition';

export interface Mix {
  parts: Partial<Record<Part, number>>; // 0..1 against the part's own level; a missing part is not even scheduled
  tone: number; // low-pass on the music, Hz
  near: number; // the mbira: 0 = a faint signal from far away, 1 = someone playing beside you
  dry: number;
  wet: number;
  wind: number;
}

/** Loudness of each part at 1.0. */
export const LEVEL: Record<Part, number> = { pad: 0.038, bass: 0.052, pulse: 0.18, glass: 0.1, mbira: 0.2, mbiraHome: 0.14 };
export const MAX_VOICES = 14;

export const mixes: Record<Place, Mix> = {
  crash: { parts: { pad: 1, bass: 0.9, pulse: 0.7, glass: 0.7, mbira: 0.55 }, tone: 3200, near: 0.1, dry: 0.6, wet: 1.1, wind: 0.035 },
  ship: { parts: { pad: 0.7, bass: 1, pulse: 1, mbira: 0.4 }, tone: 900, near: 0, dry: 0.8, wet: 0.7, wind: 0.006 },
  wilds: { parts: { pad: 1, bass: 0.8, glass: 0.9, mbira: 0.5 }, tone: 3600, near: 0, dry: 0.45, wet: 1.3, wind: 0.055 },
  origins: { parts: { pad: 0.8, bass: 0.7, pulse: 0.5, glass: 1.1, mbira: 0.9 }, tone: 5200, near: 0.35, dry: 0.7, wet: 1, wind: 0.03 },
  research: { parts: { pad: 1.15, bass: 0.8, glass: 0.9, mbira: 0.4 }, tone: 2600, near: 0.1, dry: 0.7, wet: 1.1, wind: 0.02 },
  engines: { parts: { pad: 0.8, bass: 1.15, pulse: 1.3, glass: 0.5, mbira: 0.4 }, tone: 4200, near: 0.1, dry: 0.9, wet: 0.7, wind: 0.03 },
  physics: { parts: { pad: 0.9, bass: 1.1, pulse: 0.6, glass: 1.15 }, tone: 6000, near: 0, dry: 0.45, wet: 1.4, wind: 0.02 },
  victories: { parts: { pad: 1.25, bass: 1, pulse: 0.8, glass: 1, mbira: 0.8 }, tone: 7000, near: 0.3, dry: 0.8, wet: 0.9, wind: 0.035 },
  library: { parts: { pad: 0.8, bass: 0.6, glass: 0.7, mbira: 0.5 }, tone: 2200, near: 0.15, dry: 0.8, wet: 0.8, wind: 0.018 },
  life: { parts: { pad: 0.5, bass: 0.7, glass: 0.3, mbira: 0.9, mbiraHome: 1.1 }, tone: 7500, near: 1, dry: 0.95, wet: 0.55, wind: 0.022 },
};
