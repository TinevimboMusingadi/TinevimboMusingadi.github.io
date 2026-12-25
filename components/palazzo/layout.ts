// Floor plan of the Colosseo. Units are metres. World: +y up, the visitor starts at the south (+z) and walks towards -z.
// Eight bays every 45 degrees. Bay 0 is the entrance; bays 1-7 are rooms that radiate outwards from a circular open-air arena.
//
// ROOM LOCAL FRAME (what every room component is drawn in):
//   origin = centre of the doorway's inner edge, floor level. +z = deeper into the room (0..DEPTH). x = -7..7. y = 0..8.
//   A visitor walking in looks along +z, so THEIR RIGHT IS -x and their left is +x.
//   Something on the back wall must face the visitor: rotation y = Math.PI (a plane's front faces +z by default).
//   On the wall x=+7 use rotation y = -Math.PI/2; on the wall x=-7 use rotation y = +Math.PI/2.
export type RoomId = 'origins' | 'research' | 'engines' | 'observatory' | 'victories' | 'library' | 'life';

export const ARENA_R = 18; // inner face of the arena wall
export const WALL_T = 2; // arena wall thickness; rooms start at ARENA_R + WALL_T
export const ROOM_R = ARENA_R + WALL_T;
export const ROOM = { W: 14, DEPTH: 18, H: 8 } as const;
export const DOOR = { W: 4, H: 5.6 } as const; // arched opening, total height including the arch
export const FACADE = { INNER: 40, OUTER: 43, H: 27 } as const; // three storeys of arches
export const ENTRANCE = { W: 6, H: 7 } as const; // barrel-vaulted corridor from the facade to the arena along +z
export const GATE_Z = 41.5;
export const PLAZA_R = 76;
export const EYE = 1.7;
export const START = { x: 0, z: 68 };

export interface Bay { id: RoomId; bay: number; name: string; latin: string; blurb: string; accent: string; floor: [string, string] }
export const bays: Bay[] = [
  { id: 'origins', bay: 1, name: 'Origins', latin: 'Origo', blurb: 'The flood-warning gadget that reached Regeneron ISEF', accent: '#4f7484', floor: ['#ddd9c6', '#6f8a8c'] },
  { id: 'research', bay: 2, name: 'Research', latin: 'Studium', blurb: 'How models think, and how to look inside them', accent: '#b5432a', floor: ['#e8dcc2', '#8a4a34'] },
  { id: 'engines', bay: 3, name: 'Engines', latin: 'Officina', blurb: 'TPU pods, fast decoding, agents and Keeper', accent: '#a8823a', floor: ['#b99a62', '#5a4028'] },
  { id: 'observatory', bay: 4, name: 'Observatory', latin: 'Specula', blurb: 'Dimensional Dynamics: does time stretch space?', accent: '#2f4a6d', floor: ['#c9c4b4', '#2c3c56'] },
  { id: 'victories', bay: 5, name: 'Victories', latin: 'Triumphus', blurb: 'Econet, AI4I, Cassava, ISEF', accent: '#8f2f24', floor: ['#ecdfc4', '#5c5148'] },
  { id: 'library', bay: 6, name: 'Library', latin: 'Bibliotheca', blurb: 'The channels, papers and books I learn from', accent: '#4a5a2a', floor: ['#c8b48a', '#4e5636'] },
  { id: 'life', bay: 7, name: 'Life', latin: 'Vita', blurb: 'Friends, talks, mountains and braai days', accent: '#9a5a3a', floor: ['#dcc39a', '#b07a50'] },
];
export const bayAngle = (bay: number) => (bay * Math.PI) / 4;
/** Position and rotation for a <group> that puts children in the room local frame. */
export function bayTransform(bay: number, r: number = ROOM_R) {
  const a = bayAngle(bay);
  return { position: [Math.sin(a) * r, 0, Math.cos(a) * r] as [number, number, number], rotation: [0, a, 0] as [number, number, number] };
}
export function toRoomLocal(bay: number, x: number, z: number) {
  const a = bayAngle(bay), s = Math.sin(a), c = Math.cos(a);
  return { lx: x * c - z * s, lz: x * s + z * c - ROOM_R };
}
export type Obstacle = [x: number, z: number, radius: number]; // room-local circle the visitor can't walk through
export const STATUE_R = 2.6; // centrepiece in the arena

/** Where is this point? null = blocked. `open` holds RoomIds and 'gate'. */
export function locate(x: number, z: number, open: ReadonlySet<string>, obstacles: Partial<Record<RoomId | 'plaza', Obstacle[]>>): 'plaza' | 'entrance' | 'arena' | RoomId | null {
  const r = Math.hypot(x, z);
  if (r < ARENA_R - 0.6) return r > STATUE_R + 0.4 ? 'arena' : null;
  if (Math.abs(x) < ENTRANCE.W / 2 - 0.5 && z > 0 && z <= FACADE.OUTER + 1.2) {
    if (z > GATE_Z - 0.9 && z < GATE_Z + 0.9 && !open.has('gate')) return null;
    return 'entrance';
  }
  if (r > FACADE.OUTER + 0.7) {
    if (r > PLAZA_R - 1) return null;
    for (const [ox, oz, or] of obstacles.plaza ?? []) if (Math.hypot(x - ox, z - oz) < or + 0.35) return null; // plaza circles are in world coordinates
    return 'plaza';
  }
  for (const b of bays) {
    const { lx, lz } = toRoomLocal(b.bay, x, z);
    if (lz > -3 && lz < 1 && Math.abs(lx) < DOOR.W / 2 - 0.45) return open.has(b.id) ? (lz > 0 ? b.id : 'arena') : null;
    if (lz >= 0.6 && lz < ROOM.DEPTH - 0.6 && Math.abs(lx) < ROOM.W / 2 - 0.6) {
      for (const [ox, oz, or] of obstacles[b.id] ?? []) if (Math.hypot(lx - ox, lz - oz) < or + 0.35) return null;
      return b.id;
    }
  }
  return null;
}
