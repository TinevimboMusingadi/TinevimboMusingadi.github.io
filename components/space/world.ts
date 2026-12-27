// Map of the crash site. Metres, +y up. The ship lies at the world origin with its hatch and ramp facing +z.
// It came in from -z, so its skid trench runs away behind it. Pure functions only: tested in Node, used by player, terrain and physics.
export type SiteId = 'origins' | 'research' | 'engines' | 'physics' | 'victories' | 'library' | 'life';
export type Place = 'crash' | 'ship' | 'wilds' | SiteId;

export const GRAVITY = 3.9; // m/s^2, about 0.4 g
export const WORLD_R = 118; // the visitor can't go further; cliffs rise beyond
export const EYE = 1.7;
export const START = { x: 9, z: 44, yaw: 0.2 }; // yaw 0 looks along -z, positive turns left
export const PAD_R = 12; // flat clearing around each site

export interface Site { id: SiteId; name: string; sign: string; blurb: string; x: number; z: number; color: string }
export const sites: Site[] = [
  { id: 'life', name: 'Base Camp', sign: 'CREW', blurb: 'Friends, talks, mountains and braai days', x: -12, z: 70, color: '#ffb45e' },
  { id: 'origins', name: 'First Signal', sign: 'ORIGIN', blurb: 'The flood-warning gadget that reached Regeneron ISEF', x: -52, z: 34, color: '#58e1ff' },
  { id: 'research', name: 'The Thinking Reef', sign: 'RESEARCH', blurb: 'How models think, and how to look inside them', x: 52, z: 36, color: '#b98cff' },
  { id: 'engines', name: 'The Ejected Core', sign: 'ENGINES', blurb: 'TPU pods, fast decoding, agents and Keeper', x: 66, z: -20, color: '#ff7a3c' },
  { id: 'physics', name: 'Gravity Field', sign: 'PHYSICS', blurb: 'Dimensional Dynamics, orbits and black holes to play with', x: 34, z: -70, color: '#7dffb0' },
  { id: 'library', name: 'The Archive', sign: 'LIBRARY', blurb: 'The channels, papers and books I learn from', x: -38, z: -66, color: '#7aa2ff' },
  { id: 'victories', name: 'The Monoliths', sign: 'VICTORIES', blurb: 'Econet, AI4I, Cassava, ISEF', x: -68, z: -14, color: '#ffd76a' },
];

// SITE LOCAL FRAME: origin = centre of the pad at ground level, +z points at the ship. A visitor arriving from the ship looks along
// local -z with +x on their right, so a sign's front face (+z by default) already faces them.
export const siteYaw = (s: Site) => Math.atan2(-s.x, -s.z);

const hash = (x: number, z: number) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
function noise(x: number, z: number) {
  const ix = Math.floor(x), iz = Math.floor(z), u = smooth(x - ix), v = smooth(z - iz);
  return (hash(ix, iz) * (1 - u) + hash(ix + 1, iz) * u) * (1 - v) + (hash(ix, iz + 1) * (1 - u) + hash(ix + 1, iz + 1) * u) * v;
}
/** Height of the bare planet surface. Flat (0) around the ship, flat on every pad, cliffs past WORLD_R. */
export function terrain(x: number, z: number): number {
  const r = Math.hypot(x, z);
  let h = (noise(x * 0.028 + 7, z * 0.028 + 3) - 0.5) * 11 + (noise(x * 0.09, z * 0.09) - 0.5) * 2.4;
  h *= smooth(clamp01((r - 24) / 26));
  // skid trench: a long scar behind the ship with raised lips
  if (z < -12) { const d = Math.abs(x + Math.sin(z * 0.03) * 3), k = smooth(clamp01((-12 - z) / 12)) * smooth(clamp01((104 + z) / 22)); h += k * (d < 8 ? -2.6 * smooth(1 - d / 8) : 1.7 * smooth(clamp01(1 - Math.abs(d - 12) / 4))); }
  for (const s of sites) { const d = Math.hypot(x - s.x, z - s.z); if (d < PAD_R + 12) h = padY(s) + (h - padY(s)) * smooth(clamp01((d - PAD_R) / 12)); }
  if (r > WORLD_R - 6) h += smooth(clamp01((r - WORLD_R + 6) / 46)) * (9 + noise(x * 0.05, z * 0.05) * 15);
  return h;
}
const padCache = new Map<string, number>();
export function padY(s: Site) {
  if (!padCache.has(s.id)) padCache.set(s.id, (noise(s.x * 0.028 + 7, s.z * 0.028 + 3) - 0.5) * 7);
  return padCache.get(s.id)!;
}
export function siteTransform(s: Site) { return { position: [s.x, padY(s), s.z] as [number, number, number], rotation: [0, siteYaw(s), 0] as [number, number, number] }; }
export function siteToWorld(s: Site, lx: number, lz: number) { const a = siteYaw(s), c = Math.cos(a), n = Math.sin(a); return { x: s.x + lx * c + lz * n, z: s.z - lx * n + lz * c }; }

// SHIP. Outer hull: a lens about 17 m in radius and 9 m high (the hull may be tilted a few degrees; the deck inside stays level).
export const SHIP = { R: 17, DECK_Y: 1.2, CABIN_R: 9.5, CABIN_H: 4.6, HALL_W: 3.6, HATCH_Z: 16.5, RAMP_END: 23 } as const;
export type Obstacle = [x: number, z: number, radius: number];
/** Ground height under a walker, or null where solid ship is in the way. */
export function groundAt(x: number, z: number): number | null {
  const r = Math.hypot(x, z);
  if (r < SHIP.CABIN_R) return SHIP.DECK_Y;
  if (Math.abs(x) < SHIP.HALL_W / 2 && z > 0) {
    if (z <= SHIP.HATCH_Z) return SHIP.DECK_Y;
    if (z < SHIP.RAMP_END) return SHIP.DECK_Y * (1 - (z - SHIP.HATCH_Z) / (SHIP.RAMP_END - SHIP.HATCH_Z));
  }
  if (r < SHIP.R + 0.8) return null;
  return terrain(x, z);
}
export function placeAt(x: number, z: number): Place {
  const r = Math.hypot(x, z);
  if (r < SHIP.HATCH_Z + 0.5) return 'ship';
  for (const s of sites) if (Math.hypot(x - s.x, z - s.z) < PAD_R + 4) return s.id;
  return r < 48 ? 'crash' : 'wilds';
}

/** The tour, in order. */
export const stops = ['crash', 'ship', 'origins', 'research', 'engines', 'physics', 'victories', 'library', 'life'] as const;
/** Where the tour's camera stands for a place, and what it looks at. `narrow`: a tall phone screen, which needs more distance. */
export function viewOf(stop: (typeof stops)[number], narrow = false) {
  let x = 12, z = 47, y = terrain(12, 47) + 5, tx = 0, ty = 8, tz = -8;
  const s = sites.find((q) => q.id === stop);
  if (stop === 'ship') { x = 0; z = 8.2; y = SHIP.DECK_Y + EYE; ty = SHIP.DECK_Y + 1.6; tz = -4; }
  else if (s) { const d = PAD_R + (narrow ? 9 : 2); ({ x, z } = siteToWorld(s, 0, d)); y = Math.max(terrain(x, z) + 2.2, padY(s) + 4.4); tx = s.x; tz = s.z; ty = padY(s) + 2.2; }
  const dx = tx - x, dz = tz - z;
  return { x, y, z, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(ty - y, Math.hypot(dx, dz)) };
}
