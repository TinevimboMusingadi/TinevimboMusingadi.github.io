'use client';
// Life: a salon wall of friends and places, a braai with glowing coals, the Nyanga mountains, the blue headphones and the sticker laptop.
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { now } from '@/content/life';
import type { Obstacle } from '../layout';
import type { Panel } from '../store';
import Exhibit from '../shared/Exhibit';
import TextPanel from '../shared/TextPanel';
import { travertinePlain } from '../shared/materials';
import { Hit, Kit, Photo, Sculpture, land, rough, ss, useReduced, type Buckets, type V3 } from './Origins';

const BRAAI: V3 = [4.3, 0, 6.2], HILLS: V3 = [0, 0, 10], PHONES: V3 = [-4.2, 0, 4.6], DESK: V3 = [-4.7, 0, 10.4], BENCH: V3 = [4.7, 0, 10.6];
const BACK: V3 = [0, Math.PI, 0];
const GRILL_Y = 0.98, DRUM_R = 0.38, DRUM_L = 1.25;

/* ── Nyanga in miniature: a long high ridge, a lone peak and granite boulders ── */
const HR = 1.4, PIN: [number, number] = [0.12, 0.34], ZIWA: [number, number] = [-0.78, -0.42];
function hill(x: number, z: number) {
  const r = Math.hypot(x, z); if (r > HR - 0.03) return 0;
  const n = rough(x * 1.9, z * 1.9), wall = Math.exp(-(((z - 0.34 - 0.12 * Math.sin(x * 2.6)) / 0.33) ** 2));
  const ridge = wall * (ss(-1.35, -0.45, x) - ss(0.55, 1.35, x)) * (0.72 + 0.12 * n);
  const peak = 0.42 * Math.exp(-((x - ZIWA[0]) ** 2 + (z - ZIWA[1]) ** 2) / 0.045) + 0.22 * Math.exp(-((x - 0.85) ** 2 + (z + 0.25) ** 2) / 0.05);
  return 0.06 + (0.07 + 0.045 * n + ridge + peak) * ss(HR, HR - 0.35, r);
}

function drawLife({ paint: k, stone, wood: w, glow: g }: Buckets) {
  // rugs, so the stone floor feels lived in
  const rug = (x: number, z: number, r: number, cs: string[]) => cs.forEach((c, i) => k.add(new THREE.CylinderGeometry(r * (1 - i * 0.13), r * (1 - i * 0.13), 0.012 + i * 0.004, 40), c, [x, 0.008 + i * 0.002, z]));
  rug(HILLS[0], HILLS[2], 2.5, ['#8f3a26', '#d9b36a', '#8f3a26', '#2f4a5d', '#d9b36a', '#a3512f']);
  rug(PHONES[0], PHONES[2], 1.1, ['#2f4a5d', '#e2cfa0', '#2f4a5d', '#a3512f']);

  // the mountain table
  stone.lathe([[0.75, 0], [0.75, 0.1], [0.55, 0.18], [0.42, 0.3], [0.42, 0.52], [0.9, 0.68], [1.5, 0.74], [1.5, 0.86], [1.38, 0.86], [1.38, 0.7]], '#fff', HILLS, 48);
  k.at([HILLS[0], 0.8, HILLS[2]], [0, 0, 0], () => {
    k.add(land(HR, 24, 72, hill, (x, y, z) => { const n = rough(x * 5, z * 5); return y > 0.62 ? (n > 0 ? '#a39a8a' : '#8a8172') : y > 0.4 ? (n > 0 ? '#7d8053' : '#6b7448') : y > 0.2 ? (n > 0 ? '#5f7d3a' : '#4f6c33') : n > 0.2 ? '#c4a553' : n > -0.2 ? '#a99a4a' : '#8a9143'; }), null);
    for (let i = 0; i < 44; i++) { const a = i * 2.4, r = 0.35 + Math.sqrt(i / 44) * 0.92, x = Math.cos(a) * r, z = Math.sin(a) * r, y = hill(x, z); if (y > 0.5 || r > 1.28) continue; k.add(new THREE.ConeGeometry(0.03, 0.1, 6), i % 2 ? '#35532a' : '#456832', [x, y + 0.045, z]); }
    for (const [x, z, s] of [[0.5, -0.8, 0.075], [0.6, -0.74, 0.055], [-0.25, -0.75, 0.06], [-0.98, 0.1, 0.07]] as V3[]) { k.add(new THREE.IcosahedronGeometry(s, 1), '#a08f78', [x, hill(x, z) + s * 0.6, z], [x, z, 0], [1.1, 0.8, 1]); k.add(new THREE.IcosahedronGeometry(s * 0.7, 1), '#b5a48a', [x + 0.01, hill(x, z) + s * 1.75, z], [z, x, 0], [1, 0.85, 1]); } // balancing rocks
    // marker pin on the ridge
    const y = hill(PIN[0], PIN[1]);
    k.at([PIN[0], y, PIN[1]], [0, 0, 0], () => { k.add(new THREE.ConeGeometry(0.07, 0.2, 18), '#c2301e', [0, 0.1, 0], [Math.PI, 0, 0]); k.ball(0.09, '#c2301e', [0, 0.235, 0], undefined, undefined, 18); k.ball(0.036, '#fbf1dc', [0, 0.24, -0.07], undefined, undefined, 10); });
    // the viewpoint slab from the photo, with its two arrows
    k.at([0.2, hill(0.2, -0.95), -0.95], [0, 0.15, 0], () => { k.box(0.27, 0.12, 0.19, '#c9b896', [0, 0.05, 0]); k.box(0.24, 0.014, 0.16, '#1d2740', [0, 0.118, 0], [-0.12, 0, 0]); for (const z of [-0.035, 0.035]) { k.box(0.13, 0.006, 0.012, '#d3a548', [0.01, 0.129, z], [-0.12, 0, 0]); k.add(new THREE.ConeGeometry(0.02, 0.045, 3), '#d3a548', [-0.07, 0.129, z], [0, 0, Math.PI / 2]); } });
  });
  k.box(1.5, 0.05, 0.4, '#8d6a35', [HILLS[0], 0.84, HILLS[2] - 1.56], [-0.62, 0, 0]);

  // the braai: half an oil drum on legs, with the meat on
  k.at(BRAAI, [0, 0, 0], () => {
    k.add(new THREE.CylinderGeometry(DRUM_R, DRUM_R, DRUM_L, 24, 1, true, -Math.PI / 2, Math.PI), '#2b2826', [0, GRILL_Y - 0.03, 0], [Math.PI / 2, 0, 0]);
    for (const z of [-1, 1]) {
      k.add(new THREE.CircleGeometry(DRUM_R, 24, Math.PI, Math.PI), '#363230', [0, GRILL_Y - 0.03, (z * DRUM_L) / 2]);
      k.add(new THREE.TorusGeometry(DRUM_R + 0.004, 0.014, 6, 20, Math.PI), '#4a4440', [0, GRILL_Y - 0.03, z * 0.28], [0, 0, Math.PI]);
      for (const x of [-1, 1]) k.rod([x * 0.2, GRILL_Y - 0.3, z * 0.46], [x * 0.36, 0, z * 0.56], 0.022, '#2b2826');
      k.rod([-0.31, 0.22, z * 0.53], [0.31, 0.22, z * 0.53], 0.014, '#2b2826');
    }
    for (const x of [-1, 1]) k.rod([x * DRUM_R, GRILL_Y - 0.02, -DRUM_L / 2], [x * DRUM_R, GRILL_Y - 0.02, DRUM_L / 2], 0.016, '#5a534c');
    for (let i = 0; i < 17; i++) k.rod([-DRUM_R, GRILL_Y, -0.58 + i * 0.0725], [DRUM_R, GRILL_Y, -0.58 + i * 0.0725], 0.0065, '#a9a49b', 5);
    for (const x of [-0.18, 0.18]) k.rod([x, GRILL_Y - 0.008, -0.6], [x, GRILL_Y - 0.008, 0.6], 0.007, '#a9a49b', 5);
    // boerewors in a coil
    const coil: V3[] = []; for (let i = 0; i <= 54; i++) { const a = (i / 54) * Math.PI * 5.4, r = 0.03 + (i / 54) * 0.135; coil.push([Math.cos(a) * r - 0.14, GRILL_Y + 0.032, Math.sin(a) * r - 0.38]); }
    k.tube(coil, 0.024, '#8a3a20', 110, 1, 7);
    // steaks with grill marks, ribs, maize
    for (const [x, z, a, c] of [[0.16, -0.42, 0.4, '#6f2f1c'], [-0.17, 0.0, -0.3, '#7d3820'], [0.17, -0.1, 0.9, '#65291a']] as [number, number, number, string][]) k.at([x, GRILL_Y + 0.03, z], [0, a, 0], () => { k.ball(0.125, c, undefined, [1.15, 0.2, 0.8], undefined, 14); k.tube([[-0.1, 0.014, 0.05], [0, 0.028, 0.075], [0.1, 0.014, 0.05]], 0.014, '#e3c08e', 6, 1, 5); for (const q of [-0.06, 0, 0.06]) k.box(0.012, 0.008, 0.13, '#2a120b', [q, 0.024, -0.01], [0, 0.5, 0]); });
    for (let i = 0; i < 6; i++) k.at([-0.16, GRILL_Y + 0.035, 0.2 + i * 0.052], [0, 0, 0], () => { k.ball(0.03, i % 2 ? '#8f3e1f' : '#7a3019', undefined, [4.2, 1, 1.05], undefined, 9); k.ball(0.014, '#f0dfc0', [0.135, 0, 0], [1.4, 1, 1], undefined, 6); });
    for (const z of [0.22, 0.37]) k.at([0.17, GRILL_Y + 0.045, z], [0, 0.25, 0], () => { k.add(new THREE.CapsuleGeometry(0.038, 0.19, 4, 10), '#e8b830', undefined, [0, 0, Math.PI / 2]); for (let i = 0; i < 12; i++) k.add(new THREE.TorusGeometry(0.0385, 0.006, 4, 10), i % 4 === 1 ? '#7a4a18' : '#f3cf57', [-0.095 + i * 0.0172, 0, 0], [0, Math.PI / 2, 0]); k.add(new THREE.ConeGeometry(0.036, 0.12, 7), '#9fae57', [0.18, 0, 0], [0, 0, -Math.PI / 2]); });
    // side shelf with tongs and a bowl
    k.box(0.62, 0.035, 0.34, '#8a5f38', [0, GRILL_Y - 0.04, -0.82]); for (const x of [-0.26, 0.26]) k.rod([x, GRILL_Y - 0.06, -0.96], [x, GRILL_Y - 0.3, -0.62], 0.012, '#2b2826');
    k.lathe([[0.05, 0], [0.1, 0.05], [0.115, 0.09], [0.1, 0.09], [0.001, 0.05]], '#e9dcc0', [0.18, GRILL_Y - 0.02, -0.82], 20); k.ball(0.085, '#b5301f', [0.18, GRILL_Y + 0.045, -0.82], [1, 0.35, 1]);
    for (const s of [-1, 1]) k.tube([[0.02, GRILL_Y + 0.0, -0.95], [-0.08 + s * 0.035, GRILL_Y + 0.01, -0.82], [-0.2 + s * 0.012, GRILL_Y, -0.7]], 0.009, '#c4c7ca', 8);
  });

  // garden bench with cushions and two cool drinks
  for (const x of [-0.17, 0, 0.17]) w.box(0.15, 0.05, 1.7, '#fff', [BENCH[0] + x, 0.46, BENCH[2]]);
  for (const z of [-0.65, 0.65]) { w.box(0.46, 0.08, 0.1, '#fff', [BENCH[0], 0.4, BENCH[2] + z]); for (const x of [-0.18, 0.18]) w.box(0.08, 0.42, 0.08, '#fff', [BENCH[0] + x, 0.2, BENCH[2] + z]); w.box(0.07, 0.62, 0.08, '#fff', [BENCH[0] + 0.26, 0.75, BENCH[2] + z]); }
  for (const y of [0.74, 0.96]) w.box(0.04, 0.15, 1.7, '#fff', [BENCH[0] + 0.23, y, BENCH[2]]);
  k.at(BENCH, [0, 0, 0], () => {
    k.ball(0.24, '#c9702f', [0.06, 0.7, 0.55], [0.45, 1, 1], [0, 0, -0.2], 14); k.ball(0.22, '#2f5a6d', [0.05, 0.68, 0.12], [0.45, 1, 1], [0, 0, -0.25], 14);
    for (const z of [-0.45, -0.62]) { k.cyl(0.045, 0.036, 0.14, '#eee6d4', [-0.05, 0.555, z], undefined, 14); k.cyl(0.04, 0.04, 0.006, '#d99a3a', [-0.05, 0.625, z], undefined, 14); }
  });

  // headphones on their stand
  stone.lathe([[0.42, 0], [0.42, 0.1], [0.32, 0.14], [0.26, 0.22], [0.24, 0.86], [0.32, 0.94], [0.38, 0.97], [0.38, 1.05], [0.001, 1.05]], '#fff', PHONES, 32);
  w.at([PHONES[0], 1.05, PHONES[2]], [0, 0, 0], () => { w.cyl(0.17, 0.19, 0.04, '#fff', [0, 0.02, 0], undefined, 28); w.cyl(0.025, 0.03, 0.62, '#fff', [0, 0.34, 0]); });
  k.at([PHONES[0], 1.05, PHONES[2]], [0, 2.25, 0], () => {
    k.add(new THREE.TorusGeometry(0.215, 0.028, 8, 18, Math.PI * 0.5), '#6b4426', [0, 0.43, 0], [0, 0, Math.PI * 0.25], [1, 1, 1.6]);
    const BLUE = '#a9cfe2', PALE = '#c9e2ec', DARK = '#6f93a8';
    k.add(new THREE.TorusGeometry(0.275, 0.026, 10, 36, Math.PI), BLUE, [0, 0.43, 0], undefined, [1, 1, 1.7]);
    k.add(new THREE.TorusGeometry(0.25, 0.02, 8, 26, Math.PI * 0.66), DARK, [0, 0.43, 0], [0, 0, Math.PI * 0.17], [1, 1, 2]);
    for (const s of [-1, 1]) k.at([s * 0.275, 0.35, 0], [0, 0, s * -0.1], () => {
      k.rod([0, 0.1, 0], [0, -0.02, 0], 0.018, '#dfe7ea');
      k.at([s * 0.025, -0.08, 0], [0, 0, Math.PI / 2], () => { k.cyl(0.135, 0.15, 0.07, BLUE, undefined, undefined, 28); k.add(new THREE.TorusGeometry(0.115, 0.036, 9, 28), DARK, [0, s * 0.055, 0], [Math.PI / 2, 0, 0]); k.cyl(0.105, 0.105, 0.02, PALE, [0, s * -0.038, 0], undefined, 24); k.add(new THREE.TorusGeometry(0.105, 0.007, 6, 28), '#ffffff', [0, s * -0.044, 0], [Math.PI / 2, 0, 0]); });
    });
  });

  // the speaker's desk: laptop with its lid to the room, and a microphone
  w.box(0.85, 0.07, 1.5, '#fff', [DESK[0], 0.95, DESK[2]]); w.box(0.05, 0.5, 1.36, '#fff', [DESK[0] + 0.32, 0.68, DESK[2]]);
  for (const x of [-0.34, 0.34]) for (const z of [-0.66, 0.66]) w.box(0.08, 0.92, 0.08, '#fff', [DESK[0] + x, 0.46, DESK[2] + z]);
  k.at([DESK[0] + 0.12, 0.985, DESK[2]], [0, Math.PI / 2, 0], () => { // +z faces the room
    k.box(0.98, 0.03, 0.62, '#c9ccd0', [0, 0.018, -0.3]); k.box(0.82, 0.006, 0.27, '#26282c', [0, 0.035, -0.22]); k.box(0.26, 0.004, 0.15, '#aeb2b7', [0, 0.034, -0.5]);
    k.at([0, 0.03, 0.02], [0.2, 0, 0], () => {
      k.box(0.98, 0.64, 0.022, '#d0d3d6', [0, 0.32, 0]); k.box(0.9, 0.55, 0.004, '#8fc4d8', [0, 0.33, -0.013]);
      stickers(k);
    });
    k.at([0.62, 0, -0.1], [0, 0, 0], () => { k.cyl(0.1, 0.11, 0.025, '#26282c', [0, 0.012, 0], undefined, 20); k.tube([[0, 0.02, 0], [0.02, 0.24, 0], [-0.02, 0.4, -0.05], [-0.06, 0.48, -0.12]], 0.011, '#3a3d42', 12); k.at([-0.08, 0.51, -0.15], [-0.9, 0.3, 0], () => { k.cyl(0.03, 0.022, 0.13, '#26282c', [0, 0, 0]); k.ball(0.045, '#9a9fa5', [0, 0.09, 0], undefined, undefined, 14); }); });
  });

  // strings of warm bulbs across the vault
  [4.6, 9.4, 14.4].forEach((z, j) => {
    const pts: V3[] = []; for (let i = 0; i <= 22; i++) { const u = i / 11 - 1; pts.push([u * 6.95, 4.95 - 0.75 * (1 - u * u) + 0.05 * Math.sin(i * 1.7 + j), z]); }
    k.tube(pts, 0.012, '#33271c', 44, 1, 4);
    for (let i = 2; i < 22; i += 2) { const [x, y] = pts[i]; k.cyl(0.022, 0.028, 0.07, '#33271c', [x, y - 0.045, z], undefined, 8); g.ball(0.055, '#fff', [x, y - 0.125, z], [1, 1.25, 1], undefined, 10); }
  });
}

/** Sticker shapes scattered over the lid (local frame of the lid, front at z = 0.011). The lettered ones are TextPanels. */
function stickers(k: Kit) {
  const dot = (x: number, y: number, r: number, c: string, z = 0.0125) => k.add(new THREE.CircleGeometry(r, 20), c, [x, y, z]);
  const tag = (x: number, y: number, w: number, h: number, c: string, a = 0, z = 0.0125) => k.add(new THREE.PlaneGeometry(w, h), c, [x, y, z], [0, 0, a]);
  dot(0, 0.33, 0.052, '#3a3d42'); tag(-0.012, 0.335, 0.008, 0.05, '#e8eaec', -0.2, 0.014); tag(0.014, 0.325, 0.008, 0.05, '#e8eaec', -0.2, 0.014);
  for (const [x, y, c, d] of [[-0.21, 0.37, '#ffffff', '#e0761f'], [-0.13, 0.19, '#1d2f5a', '#f0c01c'], [0.13, 0.53, '#2d8a4e', '#ffffff'], [0.42, 0.33, '#3b2a55', '#e8b830'], [-0.06, 0.53, '#ffffff', '#3f8a4a'], [0.4, 0.12, '#e8492c', '#ffffff'], [-0.42, 0.37, '#4b8bd0', '#ffffff'], [0.02, 0.09, '#ffffff', '#7a3f8a']] as [number, number, string, string][]) { dot(x, y, 0.042, '#ffffff'); dot(x, y, 0.036, c, 0.0135); dot(x, y, 0.017, d, 0.0145); }
  // a four-pointed spark, a gear and the Zimbabwean colours
  const spark: [number, number][] = []; for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, r = i % 2 ? 0.017 : 0.058; spark.push([Math.cos(a) * r, Math.sin(a) * r]); }
  k.slab(spark, 0.002, '#4a7fe0', [0.14, 0.34, 0.013]);
  k.at([-0.29, 0.1, 0.013], [0, 0, 0.3], () => { for (let i = 0; i < 4; i++) k.box(0.092, 0.018, 0.001, '#33424f', undefined, [0, 0, (i * Math.PI) / 4]); k.add(new THREE.CircleGeometry(0.034, 18), '#33424f', [0, 0, 0.001]); k.add(new THREE.CircleGeometry(0.015, 14), '#d0d3d6', [0, 0, 0.002]); });
  ['#2d8a3e', '#f0c01c', '#d2371f', '#1c1c1e', '#d2371f', '#f0c01c', '#2d8a3e'].forEach((c, i) => tag(0.41, 0.585 - i * 0.012, 0.12, 0.012, c));
}

/* ── things that move ── */
const PUFFS = 14, NOTES = 5;
function BraaiFire() {
  const reduced = useReduced(), smoke = useRef<THREE.InstancedMesh>(null);
  const own = useMemo(() => {
    const k = new Kit();
    for (let i = 0; i < 90; i++) { const u = ((i * 61) % 90) / 90, v = ((i * 37) % 90) / 90, x = (u - 0.5) * 0.6, s = 0.045 + (i % 5) * 0.009; k.add(new THREE.IcosahedronGeometry(s, 0), i % 4 === 0 ? '#5b4a44' : i % 3 ? '#ffb27a' : '#ff8a4a', [x, GRILL_Y - 0.17 - x * x * 0.2 + (i % 3) * 0.018, (v - 0.5) * 1.12], [i, i * 2, 0]); }
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d')!, gr = c.createRadialGradient(32, 32, 2, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,250,240,.85)'); gr.addColorStop(0.5, 'rgba(240,232,220,.35)'); gr.addColorStop(1, 'rgba(240,232,220,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64);
    const map = new THREE.CanvasTexture(cv);
    return {
      coalGeo: k.build(), coal: new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#ff4a10', emissiveIntensity: 1.2, roughness: 1 }),
      puffGeo: new THREE.PlaneGeometry(1, 1), map, puff: new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0.26, depthWrite: false }), o: new THREE.Object3D(), q: new THREE.Quaternion(),
    };
  }, []);
  useEffect(() => () => { for (const k of ['coalGeo', 'coal', 'puffGeo', 'map', 'puff'] as const) own[k].dispose(); }, [own]);
  useFrame(({ clock, camera }) => {
    const t = reduced ? 2.4 : clock.elapsedTime, { o, q } = own;
    own.coal.emissiveIntensity = 1.15 + 0.28 * Math.sin(t * 2.1) + 0.16 * Math.sin(t * 5.3 + 1);
    const m = smoke.current; if (!m?.parent) return;
    m.parent.getWorldQuaternion(q).invert().multiply(camera.quaternion);
    for (let i = 0; i < PUFFS; i++) {
      const p = (t * 0.13 + i / PUFFS) % 1, a = i * 2.4;
      o.position.set(Math.cos(a) * 0.14 + Math.sin(t * 0.6 + p * 5) * 0.16 * p, GRILL_Y + 0.05 + p * 2.3, Math.sin(a) * 0.38 * (1 - p * 0.6) + p * 0.35);
      o.quaternion.copy(q); o.scale.setScalar((0.2 + p * 0.95) * ss(0, 0.12, p) * (1 - ss(0.72, 1, p))); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return <><mesh geometry={own.coalGeo} material={own.coal} /><instancedMesh ref={smoke} args={[own.puffGeo, own.puff, PUFFS]} frustumCulled={false} /></>;
}

function MusicNotes() {
  const reduced = useReduced(), ref = useRef<THREE.InstancedMesh>(null);
  const own = useMemo(() => {
    const k = new Kit();
    k.ball(0.034, '#fff', [0, 0, 0], [1.25, 0.9, 0.5], [0, 0, 0.4], 10); k.box(0.011, 0.17, 0.011, '#fff', [0.036, 0.085, 0]); k.tube([[0.036, 0.168, 0], [0.075, 0.13, 0], [0.09, 0.08, 0]], 0.013, '#fff', 6, 0.3, 5);
    return { geo: k.build(), mat: new THREE.MeshStandardMaterial({ color: '#c9993f', emissive: '#8a5a14', emissiveIntensity: 0.7, roughness: 0.4 }), o: new THREE.Object3D() };
  }, []);
  useEffect(() => () => { own.geo.dispose(); own.mat.dispose(); }, [own]);
  useFrame(({ clock }) => {
    const m = ref.current; if (!m) return; const t = reduced ? 3.1 : clock.elapsedTime, { o } = own;
    for (let i = 0; i < NOTES; i++) {
      const p = (t * 0.16 + i / NOTES) % 1, a = i * 2.5 + t * 0.35;
      o.position.set(Math.cos(a) * (0.2 + p * 0.3), 1.75 + p * 0.95, Math.sin(a) * (0.2 + p * 0.3)); o.rotation.set(0, 2.25, Math.sin(t * 2 + i) * 0.25); o.scale.setScalar(1.2 * ss(0, 0.15, p) * (1 - ss(0.75, 1, p))); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[own.geo, own.mat, NOTES]} frustumCulled={false} />;
}

const P = {
  braai: { kicker: 'Off the clock', title: 'Braai days', body: 'A braai is a southern African barbecue, cooked over hot coals. I file these days under important research.', image: '/photos/braai.webp', credit: 'braai days, important research' },
  hills: { kicker: 'Where I recharge', title: 'The Nyanga mountains', body: 'A small impression of the hills of Nyanga, not a survey map. The stone marker at the viewpoint points to Mt Ziwa, 13 km away, and to Harare, 187 km away. Nyanga is also where I was named Champion of the POTRAZ AI4I Challenge in July 2026.', image: '/photos/nyanga.webp', credit: 'where I recharge' },
  phones: { kicker: 'Now listening', title: 'The blue headphones', body: `These are the headphones I wore at the Econet E-Novate hackathon in December 2026. In my ears lately: ${now.listening.join(' and ')}.`, image: '/photos/econet-portrait.webp', credit: 'Econet E-Novate, December 2026', href: '/now/', hrefLabel: 'What I am doing now' },
  laptop: { kicker: 'On the road', title: 'The sticker laptop', body: 'The photo shows me speaking into a microphone from behind it. The lid is covered in stickers, among them pandas, NumPy and IPython.', image: '/photos/talk-laptop.webp', credit: 'the sticker laptop' },
  friends: { kicker: 'August 2026', title: 'Deep Learning Indaba, Lagos', body: 'A selfie with friends at Deep Learning Indaba 2026 in Lagos, Nigeria. It was a week with Africa’s machine learning community.', href: '/life/', hrefLabel: 'See the whole gallery' },
  crew: { kicker: 'Deep Learning Indaba', title: 'The crew', body: 'A group selfie with the Indaba crew, under the warm bulbs. This room borrowed the lighting.' },
  talk: { kicker: 'On stage', title: 'Talks after dark', body: 'I gave this talk outdoors at night, in front of a projector. The slide on the screen is titled “Genesis”.' },
  braaiPhoto: { kicker: 'Off the clock', title: 'Braai days', body: 'Thumbs up, cold drink, full tray. Braai days are important research.' },
  ziwa: { kicker: 'Nyanga', title: 'Mt Ziwa 13 km, Harare 187 km', body: 'The view from a mountain-top marker in Nyanga. One line points to Mt Ziwa and the other points home to Harare.' },
  portrait: { kicker: 'December 2026', title: 'Econet E-Novate', body: 'At the Econet AI hackathon, with the blue headphones on. They have their own stand in this room.' },
} satisfies Record<string, Panel>;

export const obstacles: Obstacle[] = [
  [HILLS[0], HILLS[2], 1.6], [BRAAI[0], BRAAI[2] - 0.45, 0.6], [BRAAI[0], BRAAI[2] + 0.2, 0.6], [PHONES[0], PHONES[2], 0.45],
  [DESK[0], DESK[2] - 0.4, 0.6], [DESK[0], DESK[2] + 0.4, 0.6], [BENCH[0], BENCH[2] - 0.5, 0.5], [BENCH[0], BENCH[2] + 0.5, 0.5],
];

export default function Life() {
  return (
    <group>
      <Sculpture draw={drawLife} stone={travertinePlain()} light="#ffc774" />

      <Exhibit id="life/braai" label="Warm up at the braai" panel={P.braai} radius={2.6} anchor={[0, 1.2, 0]} position={BRAAI}><BraaiFire /><Hit size={[0.85, 1.15, 1.9]} position={[0, 0.6, -0.15]} /></Exhibit>
      <Exhibit id="life/nyanga" label="Look over Nyanga" panel={P.hills} radius={3.2} anchor={[0, 1.2, 0]} position={HILLS}>
        <Hit size={[2.6, 1.7, 2.6]} position={[0, 0.85, 0]} />
        <TextPanel width={1.4} height={0.32} position={[0, 0.882, -1.59]} rotation={[0.95, Math.PI, 0]} res={440} lines={[{ text: 'Nyanga', size: 4, font: 'display', gap: 0 }, { text: 'Mt Ziwa 13 km · Harare 187 km', size: 3, font: 'hand', color: '#9a5a3a', gap: 0 }]} />
      </Exhibit>
      <Exhibit id="life/headphones" label="Listen in" panel={P.phones} radius={2.2} position={PHONES}><MusicNotes /><Hit size={[0.8, 1.9, 0.8]} position={[0, 0.95, 0]} /></Exhibit>
      <Exhibit id="life/laptop" label="Look at the stickers" panel={P.laptop} radius={2.6} anchor={[0.5, 1.4, 0]} position={DESK}>
        <Hit size={[0.9, 1.7, 1.5]} position={[0, 0.85, 0]} />
        <group position={[0.14, 1.015, 0]} rotation={[0, Math.PI / 2, 0]}><group rotation={[0.2, 0, 0]}>
          <TextPanel width={0.24} height={0.085} position={[-0.32, 0.54, 0.0135]} rotation={[0, 0, 0.12]} res={900} background="#ffffff" ink="#1d1a54" lines={[{ text: 'pandas', size: 7, font: 'serif', gap: 0 }]} />
          <TextPanel width={0.21} height={0.085} position={[0.29, 0.46, 0.0135]} rotation={[0, 0, -0.1]} res={900} background="#ffffff" ink="#2a62b0" lines={[{ text: 'NumPy', size: 7, font: 'serif', gap: 0 }]} />
          <TextPanel width={0.2} height={0.1} position={[0.2, 0.15, 0.0135]} rotation={[0, 0, 0.06]} res={900} background="#fbe3ea" ink="#a3214f" lines={[{ text: '{ API }', size: 6.5, font: 'display', gap: 0 }]} />
          <TextPanel width={0.17} height={0.1} position={[-0.38, 0.24, 0.0135]} rotation={[0, 0, -0.08]} res={900} background="#24415c" ink="#ffffff" lines={[{ text: 'IP[y]', size: 6.5, font: 'serif', gap: 0 }]} />
        </group></group>
      </Exhibit>

      {/* the salon wall */}
      <TextPanel width={3.6} height={0.62} position={[0, 4.42, 17.9]} rotation={BACK} background={null} ink="#6b3a22" lines={[{ text: 'The life between the commits', size: 6, font: 'display', italic: true, gap: 0 }]} />
      <Photo id="life/friends" name="indaba-friends" label="Friends at the Indaba" caption="Deep Learning Indaba · Lagos" panel={P.friends} position={[0, 2.62, 17.9]} rotation={BACK} maxW={3} maxH={2.3} plaque={false} />
      <Photo id="life/crew" name="indaba-crew" label="The crew" caption="the crew" panel={P.crew} position={[2.9, 3.42, 17.9]} rotation={BACK} maxW={1.9} plaque={false} />
      <Photo id="life/talk" name="talk-night" label="Talks after dark" caption="talks after dark" panel={P.talk} position={[2.9, 1.6, 17.9]} rotation={BACK} maxW={1.9} plaque={false} />
      <Photo id="life/portrait" name="econet-portrait" label="Econet E-Novate, December 2026" caption="Econet E-Novate, December 2026" panel={P.portrait} position={[5.08, 2.5, 17.9]} rotation={BACK} maxW={1.65} maxH={2.2} plaque={false} />
      <Photo id="life/braai-photo" name="braai" label="Braai days" caption="braai days, important research" panel={P.braaiPhoto} position={[-2.75, 2.45, 17.9]} rotation={BACK} maxW={1.65} maxH={2.2} plaque={false} />
      <Photo id="life/ziwa" name="mt-ziwa" label="The Nyanga marker" caption="Nyanga: Mt Ziwa 13 km, Harare 187 km" panel={P.ziwa} position={[-4.85, 2.7, 17.9]} rotation={BACK} maxW={1.65} maxH={2.2} plaque={false} />
    </group>
  );
}
