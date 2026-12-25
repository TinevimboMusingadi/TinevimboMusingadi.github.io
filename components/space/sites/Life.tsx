'use client';
// Base Camp: a warm dome under strings of lamps, a plasma-fire braai, Mount Nyangani in light, music you can see, and friends on the wall.
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { now } from '@/content/life';
import sizes from '@/content/photo-sizes.json';
import type { Obstacle } from '../world';
import type { Panel } from '../store';
import Exhibit from '../shared/Exhibit';
import Label from '../shared/Label';
import Photo from '../shared/Photo';
import { Hit, Kit, Stars, lightMaterial, matter, mix, ramp, seeded, starMaterial, useClock, useKit, useKits, useOwn, useReduced, useVisitor, type V3 } from './kit-b';

const DOME_Z = -7, FIRE: V3 = [5.2, 0, 0.6], TABLE: V3 = [0, 0, 1.4], PHONES: V3 = [5.2, 0, 6.6], LAPTOP: V3 = [8.4, 0, 4.7], LAPTOP_YAW = -1.05, POLE: V3 = [5.4, 0, -4.6];
const CHAIRS: [number, number][] = [[5.5, -1.75], [7.5, -0.1], [6.9, 2.5]];
const POSTS: V3[] = [[-4.2, 4.8, 8.8], [3.2, 4.8, 9.2]]; // y = height; they frame the way in
const WALL_R = 8.2, wall = (a: number, r = WALL_R): V3 => [Math.sin(a) * r, 0, 1 - Math.cos(a) * r];
const WARM = '#ffb45e';

const P = {
  braai: { kicker: 'Off the clock', title: 'Braai days', body: 'A braai is a southern African barbecue, cooked over hot coals. I file these days under important research. Out here the coals are a bowl of plasma, but the idea is the same.', image: '/photos/braai.webp', credit: 'braai days, important research' },
  hills: { kicker: 'Where I recharge', title: 'Mount Nyangani and Nyanga', body: 'Mount Nyangani is the highest mountain in Zimbabwe, 2,592 metres above the sea. This hologram is my impression of it and the hills of Nyanga, not a survey map. Nyanga is also where I was named Champion of the POTRAZ AI4I Challenge in July 2026.', image: '/photos/nyanga.webp', credit: 'where I recharge' },
  phones: { kicker: 'Now listening', title: 'The blue headphones', body: `These are the headphones I wore at the Econet E-Novate hackathon in December 2026. In my ears lately: ${now.listening.join(' and ')}. Sound is a pressure wave, so it needs air to travel: the rings show the crests leaving each side.`, href: '/now/', hrefLabel: 'What I am doing now' },
  laptop: { kicker: 'On the road', title: 'The sticker laptop', body: 'The photo shows me speaking into a microphone from behind it. The lid is covered in stickers, among them pandas, NumPy and IPython.', image: '/photos/talk-laptop.webp', credit: 'the sticker laptop' },
  friends: { kicker: 'August 2026', title: 'Deep Learning Indaba, Lagos', body: 'A selfie with friends at Deep Learning Indaba 2026 in Lagos, Nigeria. It was a week with Africa’s machine learning community.', href: '/life/', hrefLabel: 'See the whole gallery' },
  crew: { kicker: 'Deep Learning Indaba', title: 'The crew', body: 'A group selfie with the Indaba crew, under the warm bulbs. The lamps over this camp borrow that light.' },
  talk: { kicker: 'On stage', title: 'Talks after dark', body: 'I gave this talk outdoors at night, in front of a projector.' },
  ziwa: { kicker: 'Nyanga', title: 'Mt Ziwa 13 km, Harare 187 km', body: 'The view from a mountain-top marker in Nyanga. One line points to Mt Ziwa and the other points home to Harare.' },
  portrait: { kicker: 'December 2026', title: 'Econet E-Novate', body: 'At the Econet AI hackathon, with the blue headphones on. They have their own stand in this camp.' },
} satisfies Record<string, Panel>;
const PHOTOS: { id: string; name: keyof typeof sizes; label: string; panel: Panel }[] = [
  { id: 'ziwa', name: 'mt-ziwa', label: 'The Nyanga marker', panel: P.ziwa }, { id: 'crew', name: 'indaba-crew', label: 'The crew', panel: P.crew }, { id: 'friends', name: 'indaba-friends', label: 'Friends at the Indaba', panel: P.friends },
  { id: 'talk', name: 'talk-night', label: 'Talks after dark', panel: P.talk }, { id: 'portrait', name: 'econet-portrait', label: 'Econet E-Novate, December 2026', panel: P.portrait },
];
const angleOf = (i: number) => -(55 + i * 17) * (Math.PI / 180);

export const obstacles: Obstacle[] = [
  [0, DOME_Z, 4.35], [0, -2.9, 1.25], [TABLE[0], TABLE[2], 1.3], [FIRE[0], FIRE[2], 0.8], ...CHAIRS.map(([x, z]): Obstacle => [x, z, 0.5]),
  [PHONES[0], PHONES[2], 0.5], [LAPTOP[0], LAPTOP[2], 0.75], [POLE[0], POLE[2], 0.35], ...POSTS.map((p): Obstacle => [p[0], p[2], 0.3]),
  ...PHOTOS.map((_, i): Obstacle => { const p = wall(angleOf(i), WALL_R + 0.95); return [p[0], p[2], 1.3]; }),
];

function drawCamp(): { body: Kit; light: Kit } {
  const b = new Kit(), g = new Kit(), rnd = seeded(19);
  /* the dome: twelve inflated gores, warm bands, a skirt of ballast bags */
  b.at([0, 0, DOME_Z], [0, 0, 0], () => {
    const d = new THREE.SphereGeometry(1, 72, 14, 0, Math.PI * 2, 0, Math.PI * 0.53), p = d.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z), puff = 0.93 + 0.09 * Math.sqrt(Math.abs(Math.sin(Math.atan2(x, z) * 6 + Math.PI / 2))) * Math.min(1, r * 1.6); p.setXYZ(i, x * 4 * puff, y * 3.8 * (0.94 + 0.06 * puff), z * 4 * puff); }
    d.computeVertexNormals(); b.add(d, (_, y) => (y > 1.02 && y < 1.5 ? new THREE.Color('#e8742f') : y > 3.3 ? new THREE.Color('#e8742f') : mix('#d8a878', '#efe3d2', y / 2.4)));
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; if (Math.cos(a) > 0.93) continue; b.ball(0.34, '#8a5a44', [Math.sin(a) * 4.1, 0.12, Math.cos(a) * 4.1], [1.6, 0.7, 0.9], [0, a, 0], 7); }
    b.cyl(0.5, 0.65, 0.3, '#5a6078', [0, 3.82, 0]); b.rod([0.2, 3.9, 0], [0.2, 5.1, 0], 0.025, '#8a90a8');
    b.torus(0.4, 0.035, '#c9ced8', [-0.5, 4.3, 0.1], [-0.7, 0.4, 0], 16); b.rod([-0.5, 3.8, 0], [-0.5, 4.25, 0.05], 0.03, '#8a90a8'); // dish
    for (const [f, e, r] of [[-0.62, 0.42, 0.42], [0.62, 0.42, 0.42], [-1.15, 0.42, 0.42], [1.15, 0.42, 0.42], [0, 0.86, 0.5], [2.4, 0.42, 0.42], [-2.4, 0.42, 0.42]]) {
      const n: V3 = [Math.sin(f) * Math.cos(e), Math.sin(e), Math.cos(f) * Math.cos(e)], at: V3 = [n[0] * 4.06, n[1] * 3.86, n[2] * 4.06];
      b.at(at, [0, f, 0], () => b.at([0, 0, 0], [-e, 0, 0], () => { b.torus(r, 0.075, '#5a6078', undefined, undefined, 18, 6); b.box(0.04, r * 2, 0.05, '#5a6078', [0, 0, 0.04]); b.box(r * 2, 0.04, 0.05, '#5a6078', [0, 0, 0.04]); }));
      g.at([at[0], at[1], at[2] + DOME_Z], [0, f, 0], () => g.at([0, 0, 0.02], [-e, 0, 0], () => g.add(new THREE.CircleGeometry(r, 18), (x, y) => mix('#ffe0a0', '#ff9a3c', Math.hypot(x, y + 0.15) / r))));
    }
    // airlock
    for (let i = 0; i < 3; i++) b.torus(1.02, 0.2, i === 1 ? '#e8742f' : '#e6d6c2', [0, 0.78, 3.72 + i * 0.36], undefined, 20, 7);
    b.cyl(1.02, 1.02, 1.1, '#6a5a58', [0, 0.78, 4.05], [Math.PI / 2, 0, 0], 18, true); b.torus(0.8, 0.09, '#5a6078', [0, 0.82, 4.62], undefined, 20, 6);
    b.box(1.7, 0.1, 1.1, '#5a6078', [0, 0.03, 5.05]);
  });
  g.ball(0.09, '#ff5a3c', [0.2, 5.15, DOME_Z], undefined, undefined, 6);
  g.add(new THREE.CircleGeometry(0.78, 22), (x, y) => mix('#fff0c8', '#ff9a3c', Math.hypot(x, y) / 0.85), [0, 0.82, DOME_Z + 4.6]);
  b.box(0.05, 1.5, 0.04, '#5a6078', [0, 0.82, DOME_Z + 4.62]); g.box(0.3, 0.05, 0.03, '#7dffb0', [0.95, 1.75, DOME_Z + 4.6]);

  /* lamp strings, from the posts and the pole up to the dome */
  const crown: V3 = [0, 4.1, DOME_Z];
  for (const p of POSTS) { b.cyl(0.05, 0.08, p[1], '#6a7088', [p[0], p[1] / 2, p[2]], undefined, 7); b.cyl(0.3, 0.36, 0.14, '#4a5162', [p[0], 0.06, p[2]], undefined, 8); g.cyl(0.1, 0.1, 0.35, WARM, [p[0], p[1] + 0.1, p[2]], undefined, 7); }
  const last = wall(angleOf(4)), first = wall(angleOf(0));
  const strings: [V3, V3, number][] = [[POSTS[0], crown, 1.5], [POSTS[1], crown, 1.5], [POSTS[1], [POLE[0], 5.2, POLE[2]], 1.35], [POSTS[0], [last[0], 3.5, last[2]], 0.3], [[POLE[0], 5.2, POLE[2]], crown, 0.4], [[first[0], 3.5, first[2]], crown, 0.4]];
  for (const [A, B, sag] of strings) {
    const len = Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]), n = Math.max(4, Math.round(len / 1.05)), at = (t: number): V3 => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - sag * 4 * t * (1 - t), A[2] + (B[2] - A[2]) * t];
    b.tube(Array.from({ length: 7 }, (_, i) => at(i / 6)), 0.012, '#2a2430', 14, 3);
    for (let i = 1; i < n; i++) { const q = at(i / n); b.cyl(0.02, 0.03, 0.07, '#2a2430', [q[0], q[1] - 0.04, q[2]], undefined, 5); g.ball(0.075, i % 4 === 0 ? '#ffd9a0' : WARM, [q[0], q[1] - 0.14, q[2]], [1, 1.25, 1], undefined, 6); }
  }

  /* the wall of photos: light strips, legs and a ridge rail */
  PHOTOS.forEach((_, i) => {
    const a = angleOf(i), p = wall(a);
    b.at(p, [0, -a, 0], () => { for (const x of [-0.6, 0.6]) { b.rod([x, 0, -0.5], [x * 0.9, 3.35, -0.13], 0.035, '#5a6078'); b.rod([x, 0, 0.12], [x * 0.95, 1.5, -0.3], 0.025, '#5a6078'); } b.box(2.3, 0.09, 0.12, '#4a5162', [0, 3.35, -0.1]); b.box(0.04, 0.05, 0.45, '#5a6078', [0, 3.42, 0.08]); b.box(1.4, 0.05, 0.1, '#4a5162', [0, 3.43, 0.3]); });
    g.at(p, [0, -a, 0], () => { g.box(1.3, 0.025, 0.07, '#ffe2b0', [0, 3.395, 0.3]); g.box(0.06, 0.06, 0.06, WARM, [-1.15, 3.35, -0.02]); });
  });

  /* the braai: a confinement bowl with two field coils, a grid, and dinner */
  b.at(FIRE, [0, 0, 0], () => {
    b.add(new THREE.LatheGeometry([[0.02, 0.36], [0.4, 0.42], [0.62, 0.62], [0.66, 0.8], [0.6, 0.8], [0.54, 0.62], [0.3, 0.48], [0.02, 0.46]].map(([x, y]) => new THREE.Vector2(x, y)), 18), '#4a5162');
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; b.rod([Math.sin(a) * 0.4, 0.5, Math.cos(a) * 0.4], [Math.sin(a) * 0.72, 0, Math.cos(a) * 0.72], 0.045, '#6a7088'); b.rod([Math.sin(a) * 0.63, 0.75, Math.cos(a) * 0.63], [Math.sin(a) * 0.63, 1.1, Math.cos(a) * 0.63], 0.022, '#8a90a8'); }
    b.torus(0.63, 0.022, '#a0a6b8', [0, 1.1, 0], [Math.PI / 2, 0, 0], 26); for (let i = -5; i <= 5; i++) { const x = i * 0.105, l = Math.sqrt(0.62 ** 2 - x * x); b.rod([x, 1.1, -l], [x, 1.1, l], 0.009, '#a0a6b8', 4); }
    // boerewors in a coil, two chops, two mealies, a skewer
    const coil: V3[] = []; for (let i = 0; i <= 34; i++) { const a = i * 0.52, r = 0.045 + i * 0.0062; coil.push([-0.22 + Math.cos(a) * r, 1.145, 0.12 + Math.sin(a) * r]); } b.tube(coil, 0.03, (x, _, z) => mix('#9a3f22', '#5a2010', 0.5 + 0.5 * Math.sin(x * 60) * Math.sin(z * 60)), 76, 6);
    for (const [x, z, r] of [[0.2, -0.28, 0.4], [-0.16, -0.36, -0.7]]) b.at([x, 1.145, z], [-Math.PI / 2, 0, r], () => { b.slab([[-0.13, -0.07], [0.02, -0.11], [0.13, -0.03], [0.1, 0.09], [-0.03, 0.12], [-0.13, 0.05]], 0.05, '#a84a28'); for (const q of [-0.06, 0, 0.06]) b.box(0.012, 0.17, 0.054, '#3a140a', [q, 0, 0], [0, 0, 0.5]); b.rod([0.1, 0.02, 0], [0.24, 0.07, 0], 0.016, '#f0e0c4'); });
    for (const [x, z] of [[0.24, 0.1], [0.34, 0.12]]) b.ball(0.05, (u, v, w) => mix('#f5c02c', '#8a4a10', Math.sin(u * 300) * Math.sin(w * 90 + v * 200) > 0.72 ? 1 : 0), [x, 1.155, z], [0.85, 0.85, 3], [0, 0.15, 0], 10);
    b.rod([-0.05, 1.15, 0.5], [0.34, 1.15, 0.36], 0.007, '#d8c8a0', 4); for (let i = 0; i < 5; i++) b.ball(0.035, ['#d2371f', '#a84a28', '#4f9a3c', '#a84a28', '#e0a21f'][i], [0.02 + i * 0.065, 1.155, 0.475 - i * 0.023], undefined, undefined, 6);
  });
  g.at(FIRE, [0, 0, 0], () => { g.torus(0.67, 0.03, '#b98cff', [0, 0.7, 0], [Math.PI / 2, 0, 0], 28); g.torus(0.55, 0.025, '#58e1ff', [0, 0.52, 0], [Math.PI / 2, 0, 0], 26); for (let i = 0; i < 16; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 0.42; g.add(new THREE.IcosahedronGeometry(0.05 + rnd() * 0.045, 0), i % 3 ? '#ff7a3c' : '#ffb27a', [Math.cos(a) * r, 0.6, Math.sin(a) * r]); } });

  /* camp chairs around it */
  CHAIRS.forEach(([x, z], i) => b.at([x, 0, z], [0, Math.atan2(FIRE[0] - x, FIRE[2] - z), 0], () => {
    const cloth = ['#c9502c', '#2f7f8f', '#d79a2c'][i];
    b.box(0.56, 0.035, 0.52, cloth, [0, 0.46, 0], [-0.1, 0, 0]); b.box(0.56, 0.62, 0.035, cloth, [0, 0.8, -0.32], [-0.24, 0, 0]); b.box(0.5, 0.12, 0.06, '#efe3d2', [0, 1.05, -0.36], [-0.24, 0, 0]);
    for (const s of [-1, 1]) { b.rod([s * 0.3, 0, 0.28], [s * 0.3, 0.68, -0.26], 0.018, '#a0a6b8'); b.rod([s * 0.3, 0, -0.32], [s * 0.3, 0.68, 0.26], 0.018, '#a0a6b8'); b.rod([s * 0.3, 0.42, -0.24], [s * 0.3, 1.12, -0.41], 0.018, '#a0a6b8'); b.box(0.08, 0.035, 0.58, '#3a3444', [s * 0.32, 0.69, 0]); }
    b.rod([-0.3, 0.02, 0.28], [0.3, 0.02, 0.28], 0.014, '#a0a6b8'); b.rod([-0.3, 0.02, -0.32], [0.3, 0.02, -0.32], 0.014, '#a0a6b8');
    if (i !== 1) b.cyl(0.045, 0.036, 0.13, '#e8b060', [0.32, 0.77, 0.16], undefined, 9);
  }));
  // cooler box between the chairs
  b.at([8.7, 0, 1.6], [0, -0.9, 0], () => { b.box(0.7, 0.42, 0.44, '#2f6f9f', [0, 0.23, 0]); b.box(0.74, 0.1, 0.48, '#efe9dc', [0, 0.49, 0]); });

  /* projector table for the mountain */
  b.at(TABLE, [0, 0, 0], () => { b.cyl(1.24, 1.3, 0.12, '#5a6480', [0, 0.84, 0], [0, 0, 0], 8); b.cyl(0.55, 1.1, 0.7, '#3a4260', [0, 0.45, 0], undefined, 8); b.cyl(0.9, 1, 0.12, '#4a5476', [0, 0.05, 0], undefined, 8); b.box(1.5, 0.05, 0.42, '#2a3250', [0, 0.78, 1.27], [0.75, 0, 0]); });
  g.torus(1.19, 0.018, '#7dffb0', [0, 0.905, TABLE[2]], [Math.PI / 2, 0, 0], 36, 4);
  g.rod([PEAK[0], 0.95 + PEAK[1], TABLE[2] + PEAK[2]], [PEAK[0], 1.3 + PEAK[1], TABLE[2] + PEAK[2]], 0.006, '#ffd76a', 4); g.add(new THREE.OctahedronGeometry(0.045, 0), '#ffd76a', [PEAK[0], 1.34 + PEAK[1], TABLE[2] + PEAK[2]]);

  /* headphones, half as large again as the real ones, on a turned stand */
  b.at(PHONES, [0, 0, 0], () => {
    b.cyl(0.32, 0.42, 0.9, '#4a5476', [0, 0.45, 0], undefined, 6); b.cyl(0.38, 0.34, 0.08, '#6a7598', [0, 0.94, 0], undefined, 6); b.cyl(0.035, 0.05, 0.95, '#a0a6b8', [0, 1.42, 0], undefined, 8);
    b.at([0, 0.98, 0], [0, 0.35, 0], () => {
      const BLUE = '#9fcbe0', PALE = '#d5eaf2', DARK = '#5f8399';
      b.add(new THREE.TorusGeometry(0.275, 0.026, 8, 26, Math.PI), BLUE, [0, 0.43, 0], undefined, [1, 1, 1.7]); b.add(new THREE.TorusGeometry(0.25, 0.02, 6, 18, Math.PI * 0.66), DARK, [0, 0.43, 0], [0, 0, Math.PI * 0.17], [1, 1, 2]);
      for (const s of [-1, 1]) b.at([s * 0.275, 0.35, 0], [0, 0, s * -0.1], () => { b.rod([0, 0.1, 0], [0, -0.02, 0], 0.018, PALE); b.at([s * 0.025, -0.08, 0], [0, 0, Math.PI / 2], () => { b.cyl(0.135, 0.15, 0.07, BLUE, undefined, undefined, 20); b.torus(0.115, 0.036, DARK, [0, s * 0.055, 0], [Math.PI / 2, 0, 0], 20, 6); b.cyl(0.105, 0.105, 0.02, PALE, [0, s * -0.038, 0], undefined, 18); }); });
    }, 1.5);
  });
  g.torus(0.36, 0.015, '#58a8ff', [PHONES[0], 0.99, PHONES[2]], [Math.PI / 2, 0, 0], 6, 4);

  /* the sticker laptop on a supply crate, lid towards the camp */
  b.at(LAPTOP, [0, LAPTOP_YAW, 0], () => {
    b.box(1.5, 0.74, 1, '#6a5a50', [0, 0.38, -0.25]); for (const y of [0.1, 0.66]) b.box(1.54, 0.07, 1.04, '#8a7a68', [0, y, -0.25]); for (const x of [-0.6, 0.6]) b.box(0.08, 0.76, 1.05, '#8a7a68', [x, 0.38, -0.25]);
    b.at([0, 0.76, 0], [0, 0, 0], () => { b.box(0.98, 0.03, 0.62, '#c9ccd0', [0, 0.018, -0.3]); b.box(0.82, 0.006, 0.27, '#26282c', [0, 0.035, -0.22]); b.at([0, 0.03, 0.02], [0.2, 0, 0], () => { b.box(0.98, 0.64, 0.022, '#c4c8ce', [0, 0.32, 0]); stickers(b); }); }, 1.45);
  });
  g.at(LAPTOP, [0, LAPTOP_YAW, 0], () => g.at([0, 0.76, 0], [0, 0, 0], () => g.at([0, 0.03, 0.02], [0.2, 0, 0], () => g.box(0.9, 0.55, 0.004, '#8fd4ff', [0, 0.33, -0.013])), 1.45));

  /* flagpole */
  b.cyl(0.04, 0.07, 8.9, '#c9ced8', [POLE[0], 4.45, POLE[2]], undefined, 8); b.cyl(0.32, 0.42, 0.22, '#5a6078', [POLE[0], 0.1, POLE[2]], undefined, 8); g.ball(0.1, WARM, [POLE[0], 8.98, POLE[2]], undefined, undefined, 8);
  return { body: b, light: g };
}

/** Stickers scattered over the lid (front at z = 0.011). The lettered ones are Labels. */
function stickers(k: Kit) {
  const dot = (x: number, y: number, r: number, c: string, z: number) => k.add(new THREE.CircleGeometry(r, 14), c, [x, y, z]);
  for (const [x, y, c, d] of [[-0.21, 0.36, '#ffffff', '#e0761f'], [-0.13, 0.18, '#1d2f5a', '#f0c01c'], [0.13, 0.54, '#2d8a4e', '#ffffff'], [0.42, 0.33, '#3b2a55', '#e8b830'], [-0.06, 0.53, '#ffffff', '#3f8a4a'], [0.4, 0.12, '#e8492c', '#ffffff'], [-0.42, 0.37, '#4b8bd0', '#ffffff'], [0.02, 0.09, '#ffffff', '#7a3f8a'], [-0.4, 0.14, '#ffd76a', '#1c1715'], [0.19, 0.13, '#ffffff', '#d2371f']] as const) { dot(x, y, 0.046, '#ffffff', 0.0135); dot(x, y, 0.04, c, 0.0165); dot(x, y, 0.018, d, 0.0195); }
  const spark: [number, number][] = []; for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, r = i % 2 ? 0.02 : 0.068; spark.push([Math.cos(a) * r, Math.sin(a) * r]); } k.slab(spark, 0.004, '#4a7fe0', [0.12, 0.34, 0.015]);
  k.at([-0.28, 0.09, 0.015], [0, 0, 0.3], () => { for (let i = 0; i < 4; i++) k.box(0.1, 0.02, 0.003, '#33424f', undefined, [0, 0, (i * Math.PI) / 4]); dot(0, 0, 0.018, '#c4c8ce', 0.004); });
  STRIPES.forEach((c, i) => k.box(0.12, 0.012, 0.003, c, [0.4, 0.585 - i * 0.012, 0.0135]));
}
const STRIPES = ['#1f8a2e', '#ffd21c', '#d8241c', '#111111', '#d8241c', '#ffd21c', '#1f8a2e'];

/* ── Nyangani in light: a long, broad whaleback with a steep side, and lower hills around it ── */
const HILL_R = 1.12;
const wave = (x: number, z: number) => Math.sin(x * 5.1 + Math.sin(z * 3.7) * 1.4) * 0.5 + Math.sin(z * 7.3 - x * 2.9 + 1.7) * 0.3 + Math.sin((x + z) * 12.1) * 0.12;
function hill(x: number, z: number) {
  const r = Math.hypot(x, z), across = z + 0.1 + 0.12 * Math.sin(x * 2.4), side = across > 0 ? 0.2 : 0.34; // steeper towards the reader
  const back = Math.exp(-((across / side) ** 2)) * (ramp(-1.05, -0.3, x) - ramp(0.4, 1.05, x)) * (0.56 + 0.07 * wave(x, z)), top = 0.13 * Math.exp(-((x - 0.16) ** 2 + (z + 0.12) ** 2) / 0.03);
  const hills = 0.17 * Math.exp(-((x + 0.62) ** 2 + (z - 0.5) ** 2) / 0.022) + 0.13 * Math.exp(-((x - 0.55) ** 2 + (z - 0.58) ** 2) / 0.03) + 0.11 * Math.exp(-((x - 0.1) ** 2 + (z - 0.78) ** 2) / 0.014);
  return (0.05 + 0.03 * wave(x * 1.4, z * 1.4) + back + top + hills) * (1 - ramp(HILL_R - 0.34, HILL_R, r));
}
const PEAK: V3 = (() => { let best: V3 = [0, 0, 0]; for (let x = -0.6; x < 0.7; x += 0.02) for (let z = -0.5; z < 0.3; z += 0.02) { const h = hill(x, z); if (h > best[1]) best = [x, h, z]; } return best; })();
function hillGeometry() {
  const plane = new THREE.PlaneGeometry(HILL_R * 2, HILL_R * 2, 44, 44).rotateX(-Math.PI / 2), p = plane.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, hill(p.getX(i), p.getZ(i))); plane.computeVertexNormals(); plane.computeBoundingSphere(); return plane;
}
const hillMaterial = () => new THREE.ShaderMaterial({
  transparent: true, side: THREE.DoubleSide, uniforms: { uT: { value: 0 } },
  vertexShader: 'varying vec3 vP, vN; void main() { vP = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float uT; varying vec3 vP, vN;
    void main() { float r = length(vP.xz); if (r > ${HILL_R.toFixed(2)}) discard; float h = vP.y / 0.72, q = vP.y * 26.0, w = fwidth(q) + 1e-4, line = 1.0 - smoothstep(w * 0.6, w * 1.7, abs(fract(q + 0.5) - 0.5));
    vec3 c = mix(vec3(0.05, 0.42, 0.26), vec3(0.95, 0.62, 0.22), smoothstep(0.1, 0.95, h)); float sun = 0.35 + 0.65 * max(0.0, dot(normalize(vN), normalize(vec3(-0.6, 0.6, 0.4))));
    float sweep = 1.0 - smoothstep(0.0, 0.05, abs(r - fract(uT * 0.16) * 1.4)); float edge = 1.0 - smoothstep(0.85, ${HILL_R.toFixed(2)}, r);
    gl_FragColor = vec4(c * (sun * 0.55 + line * 1.1 + sweep * 0.5), (0.72 + 0.28 * line) * edge);\n#include <colorspace_fragment>\n}`,
});

/* ── Fire that is truly plasma: tongues that sway, violet at the root and ember at the tip ── */
function drawFlames(k: Kit) { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 0.12 + 0.3 * Math.sqrt(i / 9) : 0, h = i ? 0.5 + ((i * 7) % 5) * 0.08 : 0.95; k.id = i; const g = new THREE.CylinderGeometry(0.01, 0.15, 1, 8, 7, true).translate(0, 0.5, 0); k.add(g, (_, y) => mix('#8a5cff', '#ff8a3c', y * 1.5).multiplyScalar(1 - y * 0.75), [Math.cos(a) * r, 0.56, Math.sin(a) * r], undefined, [1, h, 1]); } }
const flameMaterial = () => new THREE.ShaderMaterial({
  vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: { value: 0 } },
  vertexShader: `attribute float aId; uniform float uT; varying vec3 vC, vN, vV; void main() { vec3 p = position; float k = max(0.0, p.y - 0.56), f = aId * 1.9;
    p.x += k * 0.22 * sin(p.y * 7.0 - uT * 6.0 + f); p.z += k * 0.22 * cos(p.y * 6.0 - uT * 5.1 + f * 1.3); p.y = 0.56 + k * (0.86 + 0.2 * sin(uT * 7.3 + f * 2.0)); vC = color; vec4 m = modelViewMatrix * vec4(p, 1.0); vN = normalMatrix * normal; vV = -m.xyz; gl_Position = projectionMatrix * m; }`,
  fragmentShader: `varying vec3 vC, vN, vV; void main() { float f = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(vC * f * f * 0.95, 1.0);\n#include <colorspace_fragment>\n}`,
});
function drawSparks() { const s = new Stars(), rnd = seeded(8); for (let i = 0; i < 54; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 0.5, spit = i < 20; s.add([Math.cos(a) * r, rnd() * 2.6, Math.sin(a) * r], new THREE.Color(spit ? '#ffd9a0' : '#ff8a3c').multiplyScalar(spit ? 1 : 0.8), spit ? 0.02 : 0.035, [0.05 + rnd() * 0.1, 0, 0.05 + rnd() * 0.1, rnd() * 6.28]); } return s.build(); }

/** Rings of sound leaving both sides of the headphones. */
const CRESTS = 7;
function SoundWaves() {
  const ref = useRef<THREE.InstancedMesh>(null), still = useReduced(), visitor = useVisitor(ref), live = useMemo(() => ({ o: new THREE.Object3D(), c: new THREE.Color(), near: new THREE.Color('#58c8ff'), far: new THREE.Color('#b98cff'), set: false }), []);
  const own = useOwn(() => ({ geo: new THREE.TorusGeometry(1, 0.022, 3, 24).rotateY(Math.PI / 2), mat: new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }) }));
  useFrame(({ clock }) => {
    const m = ref.current; if (!m) return; const v = visitor(); if (live.set && (still || Math.hypot(v.x, v.z) > 50)) return; live.set = true;
    const t = still ? 0 : clock.elapsedTime, { o, c } = live;
    for (let i = 0; i < CRESTS * 2; i++) {
      const s = i % 2 ? 1 : -1, k = (Math.floor(i / 2) / CRESTS + t * 0.22) % 1, r = (0.17 + k * 0.42) * (1 + 0.08 * Math.sin(t * 5 + i)); // steady speed, equal spacing
      o.position.set(s * (0.5 + k * 1.15), 0, 0); o.scale.set(1, r, r); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.copy(live.near).lerp(live.far, k).multiplyScalar(ramp(0, 0.1, k) * (1 - k) * 1.1));
    }
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[own.geo, own.mat, CRESTS * 2]} position={[0, 1.4, 0]} rotation={[0, 0.35, 0]} frustumCulled={false} />;
}

/* ── The flag of Zimbabwe: seven stripes, a white triangle edged in black, a red star and a simplified golden bird ── */
function flagTexture() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const c = cv.getContext('2d')!, H = 256;
  STRIPES.forEach((s, i) => { c.fillStyle = s; c.fillRect(0, (i * H) / 7, 512, H / 7 + 1); });
  const tri = (apex: number, off: number, s: string) => { c.fillStyle = s; c.beginPath(); c.moveTo(0, off); c.lineTo(apex, H / 2); c.lineTo(0, H - off); c.closePath(); c.fill(); };
  tri(222, 0, '#111111'); tri(204, 10, '#ffffff');
  const X = 72, Y = 130; c.fillStyle = '#d8241c'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 21 : 54; c.lineTo(X + Math.cos(a) * r, Y + Math.sin(a) * r); } c.closePath(); c.fill();
  c.fillStyle = '#ffd21c'; c.strokeStyle = '#7a5a08'; c.lineWidth = 1.5; // the bird, upright on its plinth
  c.beginPath(); ([[-4, -34], [5, -36], [12, -29], [7, -25], [8, -14], [13, 4], [9, 16], [6, 22], [14, 24], [14, 32], [-14, 32], [-14, 24], [-6, 22], [-10, 12], [-11, -6], [-5, -20]] as const).forEach(([x, y]) => c.lineTo(X + x, Y + y)); c.closePath(); c.fill(); c.stroke();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const flagMaterial = (map: THREE.Texture) => new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uMap: { value: map } },
  vertexShader: `uniform float uT; varying vec2 vUv; varying float vS; void main() { vUv = uv; vec3 p = position; float a = uv.x * 7.5 - uT * 3.4 + uv.y * 0.9; p.z += sin(a) * 0.17 * uv.x; p.y -= uv.x * uv.x * 0.1; vS = cos(a) * uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
  fragmentShader: `uniform sampler2D uMap; varying vec2 vUv; varying float vS; void main() { gl_FragColor = vec4(texture2D(uMap, vUv).rgb * (0.72 + 0.24 * vS), 1.0);\n#include <colorspace_fragment>\n}`,
});

export default function Life() {
  const g = useKits(drawCamp), flames = useKit(drawFlames);
  const own = useOwn(() => { const map = flagTexture(); return { map, flag: flagMaterial(map), cloth: new THREE.PlaneGeometry(1.9, 0.95, 20, 5).translate(0.95, 0, 0), light: lightMaterial({ additive: false, base: 1.1 }), hillGeo: hillGeometry(), hill: hillMaterial(), fire: flameMaterial(), sparkGeo: drawSparks(), spark: starMaterial({ rise: 2.6, speed: 0.22 }) }; });
  useClock([own.flag, own.hill, own.fire, own.spark]);
  return (
    <group>
      <mesh geometry={g.body} material={matter(false, 0.24)} />
      <mesh geometry={g.light} material={own.light} />
      <mesh geometry={own.cloth} material={own.flag} position={[POLE[0] + 0.05, 8.3, POLE[2]]} />

      <Exhibit id="life/braai" label="Warm up at the braai" panel={P.braai} radius={2.4} anchor={[0, 1.2, 0]} position={FIRE}>
        <mesh geometry={flames} material={own.fire} /><Hit size={[1.4, 1.5, 1.4]} position={[0, 0.8, 0]} />
      </Exhibit>
      <points geometry={own.sparkGeo} material={own.spark} position={[FIRE[0], 1, FIRE[2]]} />

      <Exhibit id="life/nyanga" label="Look over Nyanga" panel={P.hills} radius={2.8} anchor={[0, 1.2, 0]} position={TABLE}>
        <mesh geometry={own.hillGeo} material={own.hill} position={[0, 0.93, 0]} /><Hit size={[2.5, 1.8, 2.5]} position={[0, 0.9, 0]} />
        <group position={[0, 0.8, 1.3]} rotation={[-0.82, 0, 0]}><Label width={1.4} height={0.36} position={[0, 0, 0.02]} res={420} background="#0a1a1e" ink="#ffe2b0" lines={[{ text: 'Mount Nyangani', size: 4.2, font: 'display', gap: 0.4 }, { text: '2,592 m · Nyanga, Zimbabwe', size: 2.8, color: '#7dffb0', gap: 0 }]} /></group>
      </Exhibit>

      <Exhibit id="life/headphones" label="Listen in" panel={P.phones} radius={2.2} anchor={[0, 1.4, 0]} position={PHONES}><SoundWaves /><Hit size={[1.1, 2, 0.9]} position={[0, 1, 0]} /></Exhibit>

      <Exhibit id="life/laptop" label="Look at the stickers" panel={P.laptop} radius={2.4} anchor={[0, 1.4, 0.6]} position={LAPTOP} rotation={[0, LAPTOP_YAW, 0]}>
        <Hit size={[1.6, 1.8, 1.2]} position={[0, 0.9, -0.2]} />
        <group position={[0, 0.76, 0]} scale={1.45}><group position={[0, 0.03, 0.02]} rotation={[0.2, 0, 0]}>
          <Label width={0.24} height={0.085} position={[-0.31, 0.54, 0.018]} rotation={[0, 0, 0.12]} res={1000} background="#ffffff" ink="#1d1a54" lines={[{ text: 'pandas', size: 7, gap: 0 }]} />
          <Label width={0.21} height={0.085} position={[0.28, 0.45, 0.018]} rotation={[0, 0, -0.1]} res={1000} background="#ffffff" ink="#2a62b0" lines={[{ text: 'NumPy', size: 7, gap: 0 }]} />
        </group></group>
      </Exhibit>

      {PHOTOS.map(({ id, name, label, panel }, i) => {
        const a = angleOf(i), { w, h } = sizes[name];
        return <Exhibit key={id} id={`life/${id}`} label={label} panel={panel} position={wall(a)} rotation={[0, -a, 0]} radius={2.4} anchor={[0, 1.6, 0.8]}><Photo src={`/photos/${name}.webp`} aspect={w / h} maxW={2.15} maxH={2} color={WARM} position={[0, 2.1, 0]} /></Exhibit>;
      })}
    </group>
  );
}
