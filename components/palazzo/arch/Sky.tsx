'use client';
// Late-afternoon sky: painted dome, low sun, drifting clouds, a flock over the rim, and the only global lights in the scene.
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

const HORIZON = '#ecd3a4';
/** <fog attach="fog" args={fogArgs} />. The colour equals the dome at the horizon, so distant hills melt into the sky. */
export const fogArgs: [string, number, number] = [HORIZON, 95, 520];

const R = 400;
const SUN = new THREE.Vector3(-0.72, 0.44, 0.54).normalize(); // over the visitor's left shoulder: rakes across the columns
const BIRDS = 16;

function rng(seed: number) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function domeGeometry() {
  const g = new THREE.SphereGeometry(R, 32, 28);
  const p = g.attributes.position; const col = new Float32Array(p.count * 3);
  const stops: [number, THREE.Color][] = ([[0, HORIZON], [0.1, '#eccb98'], [0.26, '#dfc7a4'], [0.5, '#b3bdb4'], [1, '#7899a6']] as [number, string][]).map(([t, c]) => [t, new THREE.Color(c)]);
  const warm = new THREE.Color('#ffd691'); const c = new THREE.Color(); const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).divideScalar(R);
    const e = Math.max(0, v.y);
    let k = 1; while (k < stops.length - 1 && e > stops[k][0]) k++;
    const [t0, a] = stops[k - 1], [t1, b] = stops[k];
    c.copy(a).lerp(b, (e - t0) / (t1 - t0));
    // the glow fades out at the horizon, where the sky has to match the fog
    c.lerp(warm, Math.pow(Math.max(0, v.dot(SUN)), 5) * 0.75 * Math.min(1, e / 0.12));
    c.toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

function canvas(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const sunTexture = () => canvas(256, 256, (c) => {
  const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,250,228,1)'); g.addColorStop(0.15, 'rgba(255,246,214,1)'); g.addColorStop(0.19, 'rgba(255,228,168,.55)');
  g.addColorStop(0.45, 'rgba(255,214,142,.2)'); g.addColorStop(1, 'rgba(255,206,130,0)');
  c.fillStyle = g; c.fillRect(0, 0, 256, 256);
});
/** Brush dabs: a shaded underside first, then lit tops, inside a flat-bottomed heap. */
const cloudTexture = () => canvas(512, 256, (c) => {
  const rnd = rng(41);
  const dab = (x: number, y: number, r: number, rgb: string, a: number) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.6, `rgba(${rgb},${a * 0.55})`); g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g; c.save(); c.translate(0, y * 0.35); c.scale(1, 0.65); c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
  };
  for (const [n, rgb, lift, a] of [[90, '196,160,132', 0, 0.3], [90, '240,214,178', 16, 0.32], [60, '255,243,218', 34, 0.36]] as [number, string, number, number][]) {
    for (let i = 0; i < n; i++) {
      const u = rnd() * 2 - 1, heap = (1 - u * u) * (0.55 + 0.45 * Math.abs(Math.sin(u * 5 + 1)));
      dab(256 + u * 185, 168 - lift * heap - rnd() * 70 * heap, 14 + rnd() * 34 * (0.4 + heap), rgb, a);
    }
  }
});

function wingGeometry() {
  // Tips sit at y = 1 and the instance's y scale beats them, so a flap is only a matrix update.
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 0, 0.35, -0.55, 0.45, 0.05, 0, 0, -0.35, -0.55, 0.45, 0.05, -1.3, 1, -0.25, 0, 0, -0.35,
    0, 0, 0.35, 0, 0, -0.35, 0.55, 0.45, 0.05, 0.55, 0.45, 0.05, 0, 0, -0.35, 1.3, 1, -0.25,
  ], 3));
  return g;
}

function buildSky() {
  const domeMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false });
  const dome = new THREE.Mesh(domeGeometry(), domeMat); dome.renderOrder = -10; dome.frustumCulled = false;

  const sunMat = new THREE.MeshBasicMaterial({ map: sunTexture(), transparent: true, fog: false, depthWrite: false, toneMapped: false });
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), sunMat); sun.renderOrder = -9;
  sun.position.copy(SUN).multiplyScalar(R * 0.95); sun.lookAt(0, 0, 0);

  const cloudMat = new THREE.MeshBasicMaterial({ map: cloudTexture(), transparent: true, opacity: 0.9, fog: false, depthWrite: false, toneMapped: false });
  const rnd = rng(9); const N = 15;
  const clouds = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.5), cloudMat, N); clouds.renderOrder = -8; clouds.frustumCulled = false;
  const o = new THREE.Object3D();
  for (let i = 0; i < N; i++) {
    const a = ((i + rnd() * 0.7) / N) * Math.PI * 2, e = 0.17 + rnd() * 0.42, s = (90 + rnd() * 110) * (1.25 - e);
    o.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(365);
    o.lookAt(0, 0, 0); o.scale.set(s, s * (0.6 + rnd() * 0.4), 1); o.updateMatrix(); clouds.setMatrixAt(i, o.matrix);
  }

  const birdMat = new THREE.MeshBasicMaterial({ color: '#4d3b2b', side: THREE.DoubleSide });
  const birds = new THREE.InstancedMesh(wingGeometry(), birdMat, BIRDS); birds.frustumCulled = false;
  birds.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const traits = Array.from({ length: BIRDS }, (_, i) => ({ lag: (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.7, trail: Math.ceil(i / 2) * 0.035 + rnd() * 0.02, y: rnd() * 3, beat: 4.5 + rnd() * 1.6, phase: rnd() * 6.28 }));

  const root = new THREE.Group(); root.add(dome, sun, clouds, birds);
  const dispose = () => {
    for (const m of [dome, sun, clouds, birds]) { m.geometry.dispose(); (m.material as THREE.MeshBasicMaterial).map?.dispose(); (m.material as THREE.Material).dispose(); }
    clouds.dispose(); birds.dispose();
  };
  return { root, clouds, birds, traits, dispose };
}

const dummy = new THREE.Object3D();
/** The flock flies a wide, slow loop that passes over the facade the visitor is facing. */
function poseBirds(sky: ReturnType<typeof buildSky>, t: number) {
  for (let i = 0; i < BIRDS; i++) {
    const b = sky.traits[i]; const a = t * 0.075 - b.trail - 0.4;
    const r = 44 + Math.sin(a * 3) * 7 + b.lag;
    dummy.position.set(Math.sin(a) * r * 1.15, 37 + b.y + Math.sin(a * 2) * 4 + Math.sin(t * 0.7 + b.phase) * 0.5, Math.cos(a) * r);
    dummy.rotation.set(0, a + Math.PI / 2, 0);
    const glide = Math.sin(t * 0.5 + b.phase) > 0.35 ? 0.25 : 1; // beats, then holds the wings nearly still
    dummy.scale.set(0.75, 0.16 + Math.sin(t * b.beat + b.phase) * 0.4 * glide, 0.75);
    dummy.updateMatrix(); sky.birds.setMatrixAt(i, dummy.matrix);
  }
  sky.birds.instanceMatrix.needsUpdate = true;
}

export default function Sky() {
  const sky = useMemo(() => { const s = buildSky(); poseBirds(s, 3); return s; }, []);
  const still = useRef(false);
  useEffect(() => {
    const q = window.matchMedia('(prefers-reduced-motion: reduce)'); const set = () => { still.current = q.matches; };
    set(); q.addEventListener('change', set); return () => q.removeEventListener('change', set);
  }, []);
  useEffect(() => () => sky.dispose(), [sky]);
  useFrame(({ clock }) => {
    if (still.current) return;
    const t = clock.elapsedTime; sky.clouds.rotation.y = t * 0.0022; poseBirds(sky, t);
  });
  return (
    <>
      <primitive object={sky.root} dispose={null} />
      <hemisphereLight args={['#ffe8c6', '#96714a', 1.35]} />
      <directionalLight color="#ffd9a0" intensity={2.7} position={[SUN.x * 120, SUN.y * 120, SUN.z * 120]} />
    </>
  );
}
