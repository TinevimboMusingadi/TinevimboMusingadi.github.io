'use client';
// Loose things to kick, carry and throw. sim.ts does the physics; this file draws it (6 draw calls) and handles hands.
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cue, getState, pose, setState, usables, type Usable } from '../store';
import { EYE, groundAt, terrain, type Obstacle } from '../world';
import { once } from '../shared/materials';
import { KINDS, scatter, Sim, type Body, type Kind } from './sim';

const kinds: Kind[] = ['orb', 'seed', 'puff', 'iron'];
const GLOW: Record<Kind, string> = { orb: '#58e1ff', seed: '#ff9a4a', puff: '#b98cff', iron: '#ff6a3a' };
const REACH = 2.6;

function tint(g: THREE.BufferGeometry, color: string, k = 1) {
  const s = g.index ? g.toNonIndexed() : g, c = new THREE.Color(color).multiplyScalar(k), n = s.attributes.position.count, a = new Float32Array(n * 3);
  if (s !== g) g.dispose();
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  s.setAttribute('color', new THREE.BufferAttribute(a, 3)); s.deleteAttribute('uv'); return s;
}
const merge = (l: THREE.BufferGeometry[]) => { const g = mergeGeometries(l)!; l.forEach((x) => x.dispose()); return g; };
/** Unit-radius shapes. Vertex colour above 1 reads as glow, because these materials add the vertex colour as emission too. */
function build(): Record<Kind, THREE.BufferGeometry> {
  const band = (rx: number, rz: number) => { const g = new THREE.TorusGeometry(0.97, 0.07, 4, 20); g.rotateX(rx); g.rotateZ(rz); return tint(g, GLOW.orb, 1.5); };
  const orb = merge([tint(new THREE.IcosahedronGeometry(0.96, 2), '#8b93a6', 0.35), band(Math.PI / 2, 0), band(0, 0)]);
  const spikes: THREE.BufferGeometry[] = [tint(new THREE.IcosahedronGeometry(0.86, 1), '#4d2b52', 0.6)], ico = new THREE.IcosahedronGeometry(1, 0), p = ico.attributes.position, seen = new Set<string>(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i), k = v.toArray().map((x) => x.toFixed(2)).join(); if (seen.has(k)) continue; seen.add(k);
    const c = new THREE.ConeGeometry(0.2, 0.3, 5, 1, true); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, v)); c.translate(v.x * 0.87, v.y * 0.87, v.z * 0.87); spikes.push(tint(c, GLOW.seed, 1.4));
  }
  ico.dispose();
  const lump = (g: THREE.BufferGeometry, amp: number) => { const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), k = 1 - amp * (0.5 + 0.5 * Math.sin(x * 5.1 + y * 3.7) * Math.cos(z * 4.3 - y * 2.9)); q.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; };
  const puff = tint(lump(new THREE.IcosahedronGeometry(1, 2), 0.12), GLOW.puff, 0.85);
  const iron = tint(lump(new THREE.IcosahedronGeometry(1, 2), 0.24), '#4a3f45', 0.5), c = iron.attributes.color, q = iron.attributes.position, hot = new THREE.Color(GLOW.iron);
  for (let i = 0; i < c.count; i += 3) if (Math.sin(q.getX(i) * 9 + q.getY(i) * 7) * Math.sin(q.getZ(i) * 8) > 0.55) for (let j = 0; j < 3; j++) c.setXYZ(i + j, hot.r * 1.3, hot.g * 1.3, hot.b * 1.3); // embers from the fall
  return { orb, seed: merge(spikes), puff, iron };
}
/** Standard material whose vertex colour also glows, so bodies read at dusk. */
const lit = (kind: Kind) => once(`body-${kind}`, () => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: kind === 'puff' ? 1 : 0.5, metalness: kind === 'iron' ? 0.5 : 0.1, flatShading: kind !== 'puff', emissive: '#ffffff', emissiveIntensity: kind === 'puff' ? 0.75 : 0.5 });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb;'); };
  return m;
});
const blob = (key: string, additive: boolean) => once(key, () => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d')!, g = c.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), color: additive ? '#ffffff' : '#000000', transparent: true, opacity: additive ? 0.3 : 0.55, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, fog: !additive, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
});

const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), N = new THREE.Vector3(), DIR = new THREE.Vector3(), AIM = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), FACE = new THREE.Vector3(0, 0, 1);
const E = 0.25;

export default function Bodies({ obstacles }: { obstacles: Obstacle[] }) {
  const camera = useThree((s) => s.camera), canvas = useThree((s) => s.gl.domElement);
  const geo = useMemo(build, []), quad = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  // Settle first, so nothing is seen falling into place
  const sim = useMemo(() => { const s = new Sim(scatter(), obstacles); s.wind = false; for (let i = 0; i < 1200 && s.bodies.some((b) => !b.asleep); i++) s.step(null); s.bodies.forEach((b) => { b.home = [b.x, b.y + 0.1, b.z]; }); return s;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { sim.obstacles = obstacles; }, [sim, obstacles]);
  const slots = useMemo(() => { const n = { orb: 0, seed: 0, puff: 0, iron: 0 }; return sim.bodies.map((b) => n[b.kind]++); }, [sim]);
  const meshes = useRef<Partial<Record<Kind, THREE.InstancedMesh | null>>>({}), shade = useRef<THREE.InstancedMesh>(null), halo = useRef<THREE.InstancedMesh>(null);
  const hand = useRef<{ body: Body | null; quiet: number }>({ body: null, quiet: 0 });

  const act = useMemo(() => {
    const drop = (speed: number) => {
      const b = hand.current.body; if (!b) return;
      hand.current.body = null; usables.delete('body/throw');
      camera.getWorldDirection(DIR); const eye: [number, number, number] = [pose.x, pose.y + EYE, pose.z];
      sim.release(b, eye, [DIR.x * speed + pose.vx, (DIR.y + (speed ? 0.12 : 0)) * speed + pose.vy, DIR.z * speed + pose.vz]);
      setState({ carrying: null });
      if (speed) cue('throw', Math.min(1, speed / 14));
    };
    return {
      drop, toss: () => { const b = hand.current.body; if (b) drop(KINDS[b.kind].toss); },
      take: (b: Body) => {
        if (hand.current.body || b.held) return;
        sim.hold(b); hand.current.body = b; setState({ carrying: KINDS[b.kind].name }); cue('pickup');
        sim.bodies.forEach((_, i) => usables.delete(`body/${i}`)); usables.set('body/throw', throwing);
        throwing.label = `Throw the ${KINDS[b.kind].name}`;
      },
    };
  }, [sim, camera]);
  // The throw prompt sits on the visitor, so it always wins over whatever is nearby. Entries are reused, never rebuilt.
  const throwing = useMemo<Usable>(() => ({ id: 'body/throw', label: 'Throw', x: 0, y: 0, z: 0, radius: 2, activate: () => {} }), []);
  const entries = useMemo<Usable[]>(() => sim.bodies.map((b, i) => ({ id: `body/${i}`, label: `Pick up the ${KINDS[b.kind].name}`, x: b.x, y: b.y, z: b.z, radius: REACH, activate: () => act.take(b) })), [sim, act]);
  useEffect(() => { throwing.activate = act.toss; }, [throwing, act]);

  useEffect(() => {
    let sx = 0, sy = 0, armed = false;
    const down = (e: PointerEvent) => { sx = e.clientX; sy = e.clientY; armed = !!hand.current.body; }; // must already be carrying when the press begins
    const click = (e: MouseEvent) => { if (!armed || !hand.current.body || getState().panel || Math.hypot(e.clientX - sx, e.clientY - sy) > 6) return; armed = false; e.stopPropagation(); act.toss(); };
    canvas.addEventListener('pointerdown', down); canvas.addEventListener('click', click);
    return () => { canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('click', click); };
  }, [canvas, act]);
  useEffect(() => () => { // leaving the world
    const b = hand.current.body; if (b) { b.held = false; hand.current.body = null; setState({ carrying: null }); }
    usables.delete('body/throw'); sim.bodies.forEach((_, i) => usables.delete(`body/${i}`));
  }, [sim]);
  useEffect(() => () => { Object.values(geo).forEach((g) => g.dispose()); quad.dispose(); }, [geo, quad]);

  const place = (b: Body, i: number, a: number) => {
    const x = b.px + (b.x - b.px) * a, y = b.py + (b.y - b.py) * a, z = b.pz + (b.z - b.pz) * a;
    M.compose(P.set(x, y, z), Q.fromArray(b.q), S.setScalar(b.r)); meshes.current[b.kind]?.setMatrixAt(slots[i], M);
    const walkable = groundAt(x, z), g = walkable !== null && y > walkable - 0.1 ? walkable : terrain(x, z), high = Math.max(0, y - b.r - g), hidden = high > 3 || (walkable === null && high > 0.5); // on top of the hull: no ground to mark
    if (walkable === null || walkable !== terrain(x, z)) N.set(0, 1, 0); else N.set(terrain(x - E, z) - terrain(x + E, z), 2 * E, terrain(x, z - E) - terrain(x, z + E)).normalize();
    Q.setFromUnitVectors(FACE, N); P.set(x, g, z).addScaledVector(N, 0.03);
    shade.current?.setMatrixAt(i, M.compose(P, Q, S.setScalar(hidden ? 0 : b.r * 2.6 * (1 - high / 4)))); P.addScaledVector(N, 0.015);
    halo.current?.setMatrixAt(i, M.compose(P, Q, S.setScalar(hidden ? 0 : b.r * 5.5 * (1 - high / 4))));
  };
  const flush = () => { [...Object.values(meshes.current), shade.current, halo.current].forEach((m) => { if (m) m.instanceMatrix.needsUpdate = true; }); };

  useEffect(() => {
    sim.wind = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const c = new THREE.Color(); sim.bodies.forEach((b, i) => { halo.current?.setColorAt(i, c.set(GLOW[b.kind])); place(b, i, 1); }); flush();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sim]);

  useFrame((_, raw) => {
    const st = getState(), h = hand.current, on = st.phase === 'play' && st.view === 'walk', dt = Math.min(raw, 0.1);
    const held = h.body;
    if (held) {
      if (!on) act.drop(0);
      else {
        camera.getWorldDirection(DIR); AIM.copy(camera.position).addScaledVector(DIR, 1.3 + held.r * 2);
        const side = 0.45 + held.r * 0.9; AIM.x += Math.cos(pose.yaw) * side; AIM.z -= Math.sin(pose.yaw) * side; AIM.y -= 0.3 + held.r * 0.6; // held low and to the right, clear of the view
        const far = (held.x - AIM.x) ** 2 + (held.y - AIM.y) ** 2 + (held.z - AIM.z) ** 2 > 9, k = far ? 1 : 1 - Math.exp(-14 * dt);
        held.x += (AIM.x - held.x) * k; held.y += (AIM.y - held.y) * k; held.z += (AIM.z - held.z) * k; held.px = held.x; held.py = held.y; held.pz = held.z;
        throwing.x = pose.x; throwing.y = pose.y + EYE; throwing.z = pose.z;
      }
    }
    sim.advance(dt, on ? pose : null);
    h.quiet -= dt;
    if (sim.knock > 0.06 && h.quiet <= 0) { cue('bump', Math.min(1, sim.knock)); h.quiet = 0.09; }
    sim.knock = 0;
    let dirty = false;
    sim.bodies.forEach((b, i) => {
      if (!b.asleep || b.x !== b.px || b.y !== b.py || b.z !== b.pz) { place(b, i, sim.alpha); dirty = true; if (b.asleep) { b.px = b.x; b.py = b.y; b.pz = b.z; } }
      if (!on || hand.current.body) return;
      const near = (b.x - pose.x) ** 2 + (b.z - pose.z) ** 2 < 16 && Math.abs(b.y - pose.y - 1) < 2.2, u = entries[i];
      if (near) { u.x = b.x; u.y = b.y; u.z = b.z; if (!usables.has(u.id)) usables.set(u.id, u); } else if (usables.has(u.id)) usables.delete(u.id);
    });
    if (dirty) flush();
  });

  const count = (k: Kind) => sim.bodies.filter((b) => b.kind === k).length;
  return (
    <group>
      {kinds.map((k) => <instancedMesh key={k} ref={(m) => { meshes.current[k] = m; }} args={[geo[k], lit(k), count(k)]} frustumCulled={false} />)}
      <instancedMesh ref={shade} args={[quad, blob('body-shade', false), sim.bodies.length]} frustumCulled={false} renderOrder={1} />
      <instancedMesh ref={halo} args={[quad, blob('body-halo', true), sim.bodies.length]} frustumCulled={false} renderOrder={2} />
    </group>
  );
}
