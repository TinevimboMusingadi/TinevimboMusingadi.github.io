// Real images, textures and models used in the space world, with their credits.
// Files are made by scripts/space-assets.mjs. NASA does not endorse this site.
export type SpaceAsset = {
  id: string; file: string; kind: 'map' | 'sky' | 'ground' | 'model' | 'photo';
  title: string; credit: string; source: string; licence: string;
  /** Models only. Metres along x, y (up), z (front). Origin is centred on the ground. */
  triangles?: number; size?: [number, number, number];
};

const NASA = 'NASA media, generally not subject to copyright in the United States (NASA media usage guidelines)';
const JPL = 'Free to use with credit (JPL image use policy)';
const CC0 = 'CC0 1.0';
const dir = '/space/real/', n3d = 'https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/';

export const spaceAssets: SpaceAsset[] = [
  { id: 'jupiter', file: dir + 'jupiter.webp', kind: 'map', title: 'Jupiter, mapped by Cassini', credit: 'NASA/JPL/Space Science Institute', source: 'https://science.nasa.gov/photojournal/cassinis-best-maps-of-jupiter-cylindrical-map/', licence: JPL },
  { id: 'starmap', file: dir + 'starmap.webp', kind: 'sky', title: 'Deep Star Maps 2020', credit: "NASA's Scientific Visualization Studio, Ernie Wright. Star data: Gaia DR2, ESA/Gaia/DPAC", source: 'https://svs.gsfc.nasa.gov/4851', licence: NASA },
  { id: 'ground-color', file: dir + 'ground-color.webp', kind: 'ground', title: 'Red Mud Stones, colour', credit: 'Poly Haven', source: 'https://polyhaven.com/a/red_mud_stones', licence: CC0 },
  { id: 'ground-normal', file: dir + 'ground-normal.webp', kind: 'ground', title: 'Red Mud Stones, normal (OpenGL)', credit: 'Poly Haven', source: 'https://polyhaven.com/a/red_mud_stones', licence: CC0 },
  { id: 'astronaut', file: dir + 'astronaut.glb', kind: 'model', title: 'Astronaut', credit: 'NASA', source: n3d + 'Astronaut', licence: NASA, triangles: 6381, size: [1.86, 2.0, 0.74] },
  { id: 'rover', file: dir + 'rover.glb', kind: 'model', title: 'Perseverance rover', credit: 'NASA/JPL-Caltech', source: n3d + 'Mars%202020%20Perseverance%20Rover', licence: NASA, triangles: 40182, size: [2.7, 2.23, 3.1] },
  { id: 'dish', file: dir + 'dish.glb', kind: 'model', title: 'Deep Space Network 70-metre antenna', credit: 'NASA/JPL-Caltech', source: n3d + 'Deep%20Space%20Network%2070-meter', licence: NASA, triangles: 33136, size: [70.0, 72.85, 70.0] },
  { id: 'telescope', file: dir + 'telescope.glb', kind: 'model', title: 'Hubble Space Telescope', credit: 'NASA', source: n3d + 'Hubble%20Space%20Telescope%20(A)', licence: NASA, triangles: 7672, size: [11.52, 13.2, 12.6] },
  { id: 'black-hole', file: dir + 'black-hole.webp', kind: 'photo', title: 'Simulated black hole and its accretion disk', credit: "NASA's Goddard Space Flight Center/Jeremy Schnittman", source: 'https://svs.gsfc.nasa.gov/13326', licence: NASA },
  { id: 'helix-nebula', file: dir + 'helix-nebula.webp', kind: 'photo', title: 'The Helix Nebula, seen by Spitzer and GALEX', credit: 'NASA/JPL-Caltech', source: 'https://images.nasa.gov/details/PIA15817', licence: JPL },
  { id: 'moon-bootprint', file: dir + 'moon-bootprint.webp', kind: 'photo', title: 'Apollo 11 bootprint on the Moon', credit: 'NASA', source: 'https://images.nasa.gov/details/as11-40-5877', licence: NASA },
];
