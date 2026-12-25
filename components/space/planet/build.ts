'use client';
// Puts the planet together as one THREE.Group: 20 draw calls, nothing created after this.
import * as THREE from 'three';
import { terrain } from '../world';
import { arches, beacons, columns, crystals, ferns, granite, mist, nacelle, parasols, rng, rocks, trenchX, tufts, type Item } from './layout';
import { archGeometry, boulder, fernGeometry, groundGeometry, horizonGeometry, parasolGeometry, prism, tuftGeometry, wreckGeometry } from './geometry';
import * as mat from './materials';

const D = new THREE.Object3D(), K = new THREE.Color();
function instances(g: THREE.BufferGeometry, m: THREE.Material, list: Item[], gain = 1) {
  const mesh = new THREE.InstancedMesh(g, m, list.length);
  list.forEach((o, i) => { D.position.set(o.x, o.y, o.z); D.rotation.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0); D.scale.set(o.sx, o.sy, o.sz); D.updateMatrix(); mesh.setMatrixAt(i, D.matrix); mesh.setColorAt(i, K.set(o.color).multiplyScalar(gain)); });
  mesh.computeBoundingSphere(); return mesh;
}
function points(m: THREE.Material, pos: number[], tint: number[]) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aTint', new THREE.Float32BufferAttribute(tint, 4));
  const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
}
function cards(m: THREE.Material, at: number[], kind: number[], order: number) {
  const q = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.getAttribute('position')); g.setAttribute('uv', q.getAttribute('uv'));
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 3)); g.setAttribute('aKind', new THREE.InstancedBufferAttribute(new Float32Array(kind), 4)); g.instanceCount = at.length / 3;
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = order; return mesh;
}

export function buildPlanet() {
  const group = new THREE.Group(), r = rng(1234), wreck = wreckGeometry();
  const stem: Item[] = beacons.map((b) => ({ x: b.x, y: b.y - 0.1, z: b.z, sx: 0.045, sy: 0.85, sz: 0.045, color: '#2c2a35' }));
  const head: Item[] = beacons.map((b) => ({ x: b.x, y: b.y + 0.86, z: b.z, sx: 0.09, sy: 0.17, sz: 0.09, color: b.color }));
  group.add(
    new THREE.Mesh(groundGeometry(), mat.groundMat()), new THREE.Mesh(horizonGeometry(), mat.horizonMat()),
    instances(prism(0.03), mat.rockMat(), columns), instances(boulder(1, 0.3, 0.1, 9), mat.rockMat(), rocks), instances(archGeometry(), mat.rockMat(), arches), instances(boulder(2, 0.05, 0.22, 21), mat.rockMat(true), granite),
    instances(prism(0.3), mat.crystalMat(), crystals), instances(parasolGeometry(), mat.plantMat(), parasols), instances(fernGeometry(), mat.plantMat(), ferns), instances(tuftGeometry(), mat.plantMat(), tufts),
    new THREE.Mesh(wreck.hull, mat.wreckHull()), new THREE.Mesh(wreck.dark, mat.wreckDark()), new THREE.Mesh(wreck.hot, mat.hotMat()),
    instances(prism(0.05), mat.rockMat(), stem), instances(new THREE.OctahedronGeometry(1), mat.beaconMat(), head, 1.5),
  );
  const pos: number[] = [], tint: number[] = [];
  for (const b of beacons) { pos.push(b.x, b.y + 0.86, b.z); K.set(b.color); tint.push(K.r, K.g, K.b, b.d); }
  group.add(points(mat.haloMat(), pos, tint));
  const sp: number[] = [], st: number[] = [];
  for (let i = 0; i < 240; i++) { sp.push(r() * 56, r() ** 1.6, r() * 56); K.set(['#58e1ff', '#7dffb0', '#b98cff', '#ffd9a0'][i % 4]); st.push(K.r, K.g, K.b, r() * 20); }
  group.add(points(mat.sporeMat(), sp, st));
  const ep: number[] = [], et: number[] = [];
  for (let i = 0; i < 130; i++) { const z = -19 - r() ** 1.5 * 66, x = trenchX(z) + (r() - 0.5) * 9; ep.push(x, terrain(x, z), z); et.push(r(), 0.05 + r() * 0.1, 0, r()); }
  group.add(points(mat.emberMat(), ep, et));
  group.add(cards(mat.mistMat(), mist.flatMap((m) => [m.x, m.y, m.z]), mist.flatMap((m, i) => [m.s, i * 0.37, 0, 0]), 2));
  const vents = [[trenchX(-25), -25, 1.6, 22], [trenchX(-52) + 2, -52, 1.2, 15], [nacelle.x + Math.sin(nacelle.yaw) * -5.5, nacelle.z - Math.cos(nacelle.yaw) * 5.5, 1.1, 17]], sa: number[] = [], sk: number[] = [];
  vents.forEach(([x, z, s, h], v) => { for (let i = 0; i < 7; i++) { sa.push(x + (r() - 0.5) * 2, terrain(x, z), z + (r() - 0.5) * 2); sk.push(s * (1.3 + r()), (i + v / 3) / 7, r() * 6.283, h); } });
  group.add(cards(mat.smokeMat(), sa, sk, 3));
  group.traverse((o) => { o.matrixAutoUpdate = false; });
  const dispose = () => group.children.forEach((o) => { (o as THREE.Mesh).geometry.dispose(); if (o instanceof THREE.InstancedMesh) o.dispose(); });
  return { group, dispose };
}
