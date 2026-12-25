'use client';
// Building kit for the Origins, Research and Engines sites: fixed props merge into one mesh, moving copies are instanced.
import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { projects, themeLabels } from '@/content/projects';
import { sites, type Obstacle, type SiteId } from '../world';
import type { Panel } from '../store';
import Label from '../shared/Label';
import { C, hull, once } from '../shared/materials';

export type V3 = [number, number, number];
export const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
export const cyl = (top: number, bottom: number, h: number, seg = 10) => new THREE.CylinderGeometry(top, bottom, h, seg);
export const ball = (r: number, seg = 10) => new THREE.SphereGeometry(r, seg, Math.max(4, Math.round(seg * 0.7)));
export const ring = (r: number, tube: number, seg = 28, arc = Math.PI * 2, radial = 5) => new THREE.TorusGeometry(r, tube, radial, seg, arc);
export const ico = (r: number, detail = 0) => new THREE.IcosahedronGeometry(r, detail);
export const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mix = THREE.MathUtils.lerp;
export function rng(seed: number) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

const UP = new THREE.Vector3(0, 1, 0);
const matrix = (p: V3, r: V3, s: number | V3) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));
/** Hard-edged facets, with corners pushed about by `jitter` for rock. */
export function facets(g: THREE.BufferGeometry, jitter = 0) {
  const p = g.attributes.position;
  if (jitter) for (let i = 0; i < p.count; i++) { // the same corner always moves the same way, so no cracks open
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + jitter * Math.sin(Math.round(x * 50) * 1.7 + Math.round(y * 50) * 2.9 + Math.round(z * 50) * 4.3);
    p.setXYZ(i, x * k, y * k, z * k);
  }
  const f = g.index ? g.toNonIndexed() : g; if (f !== g) g.dispose();
  f.computeVertexNormals(); return f;
}

/** Collects coloured parts and merges them. `glow` above 0 makes a part shine in its own colour. */
export class Build {
  private parts: THREE.BufferGeometry[] = [];
  private m = new THREE.Matrix4();
  /** Parts added inside `fn` are placed relative to this transform. */
  at(p: V3, r: V3, fn: () => void, s = 1) { const saved = this.m.clone(); this.m.multiply(matrix(p, r, s)); fn(); this.m.copy(saved); return this; }
  add(g: THREE.BufferGeometry, color: string, glow = 0, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: number | V3 = 1) {
    const plate = g.type === 'BoxGeometry';
    g.applyMatrix4(matrix(p, r, s));
    const n = g.attributes.position.count, pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
    if (plate) for (let i = 0; i < n; i++) { // hull panels keep their size on every box
      const x = Math.abs(nor.getX(i)), y = Math.abs(nor.getY(i)), z = Math.abs(nor.getZ(i));
      const a = x > y && x > z ? pos.getZ(i) : pos.getX(i), b = y > x && y > z ? pos.getZ(i) : pos.getY(i); uv.setXY(i, a / 3, b / 3);
    }
    g.applyMatrix4(this.m);
    const c = new THREE.Color(color), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(col, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(n).fill(glow), 1));
    if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i));
    this.parts.push(g); return this;
  }
  /** A round bar from a to b. */
  rod(a: V3, b: V3, r: number, color: string, glow = 0, seg = 5) {
    const p = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(p);
    const g = new THREE.CylinderGeometry(r, r, d.length(), seg, 1, true).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    return this.add(g, color, glow, [p.x + d.x / 2, p.y + d.y / 2, p.z + d.z / 2]);
  }
  tube(pts: V3[], r: number, color: string, glow = 0, seg = 16, radial = 5) {
    return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, radial), color, glow);
  }
  build() { const g = mergeGeometries(this.parts); this.parts.forEach((p) => p.dispose()); this.parts = []; g.computeBoundingSphere(); return g; }
}

/** Panelled metal coloured by vertex; the aGlow attribute lets lamps live in the same draw call. */
export const paint = () => once('kit-a-paint', () => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: (hull('#ffffff') as THREE.MeshStandardMaterial).map, roughness: 0.6, metalness: 0.2, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vGlow;');
  };
  m.customProgramCacheKey = () => 'kit-a-paint';
  return m;
});
/** Self-lit, coloured per instance. */
export const lit = () => once('kit-a-lit', () => new THREE.MeshBasicMaterial({ toneMapped: false }));
/** Additive light, coloured per instance (black = invisible). */
export const beam = () => once('kit-a-beam', () => new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }));
/** Soft column of light for landmarks: brightest at the foot, gone at the top. */
export const shaft = (key: string, color: string, strength = 0.5) => once(`kit-a-shaft-${key}`, () => new THREE.ShaderMaterial({
  uniforms: { uColor: { value: new THREE.Color(color) }, uK: { value: strength } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: 'varying vec2 vUv; varying float vF; void main(){ vUv = uv; vec4 p = modelViewMatrix * vec4(position,1.); vec3 n = normalize(normalMatrix * normal); vF = abs(dot(n, normalize(p.xyz))); gl_Position = projectionMatrix * p; }',
  fragmentShader: 'uniform vec3 uColor; uniform float uK; varying vec2 vUv; varying float vF; void main(){ float a = pow(1. - vUv.y, 1.6) * vF * vF * uK; gl_FragColor = vec4(uColor, a);\n#include <colorspace_fragment>\n}',
}));

export function useGeo(make: () => THREE.BufferGeometry) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const g = useMemo(make, []);
  useEffect(() => () => g.dispose(), [g]);
  return g;
}
export const useBuild = (draw: (b: Build) => void) => useGeo(() => { const b = new Build(); draw(b); return b.build(); });

const ob = new THREE.Object3D(), col = new THREE.Color();
export function place(m: THREE.InstancedMesh, i: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s: number | V3 = 1) {
  ob.position.set(x, y, z); ob.rotation.set(rx, ry, rz);
  if (typeof s === 'number') ob.scale.setScalar(Math.max(s, 0.0001)); else ob.scale.set(s[0], s[1], s[2]);
  ob.updateMatrix(); m.setMatrixAt(i, ob.matrix);
}
/** Colour an instance: mix a to b by k, then multiply by gain. */
export function dye(m: THREE.InstancedMesh, i: number, a: THREE.Color, b: THREE.Color = a, k = 0, gain = 1) { m.setColorAt(i, col.copy(a).lerp(b, k).multiplyScalar(gain)); }
export function flush(m: THREE.InstancedMesh) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }

const noHit = () => {};
/** A mesh the pointer ignores, so clicking tests only the small Hit boxes. */
export function Solid({ geo, mat, at, ...rest }: { geo: THREE.BufferGeometry; mat: THREE.Material; at?: RefObject<THREE.Mesh | null>; position?: V3; rotation?: V3 }) {
  return <mesh ref={at} geometry={geo} material={mat} raycast={noHit} {...rest} />;
}
/** Many copies in one draw call. `reach` is the radius the copies stay within, for culling. */
export function Swarm({ at, geo, mat, count, reach, center = [0, 0, 0] }: { at: RefObject<THREE.InstancedMesh | null>; geo: THREE.BufferGeometry; mat: THREE.Material; count: number; reach: number; center?: V3 }) {
  const [x, y, z] = center;
  useLayoutEffect(() => {
    const m = at.current; if (!m) return;
    m.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, z), reach);
    // give every copy a colour up front, so the shader is compiled only once
    for (let i = 0; i < count; i++) m.setColorAt(i, col.set('#ffffff'));
  }, [at, x, y, z, reach, count]);
  return <instancedMesh ref={at} args={[geo, mat, count]} raycast={noHit} />;
}
/** Invisible click target: raycast, never drawn. */
export function Hit({ size, position }: { size: V3; position?: V3 }) { return <mesh visible={false} position={position}><boxGeometry args={size} /></mesh>; }

const away = (id: SiteId, cam: THREE.Camera) => { const s = sites.find((q) => q.id === id)!; return Math.hypot(cam.matrixWorld.elements[12] - s.x, cam.matrixWorld.elements[14] - s.z); };
export function useReduced() { return useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []); }
/** Runs fn(time, dt) while the camera is within `reach` metres of the site. Visitors who prefer reduced motion get one pose, at `still` seconds. */
export function useMotion(id: SiteId, reach: number, still: number, fn: (t: number, dt: number) => void) {
  const reduced = useReduced(), posed = useRef(false);
  useFrame(({ clock, camera }, dt) => {
    if (posed.current && (reduced || away(id, camera) > reach)) return;
    posed.current = true; fn(reduced ? still : clock.elapsedTime, reduced ? 0 : Math.min(dt, 0.1));
  });
}
/** Small details, hidden once they are too far off to make out. */
export function Near({ id, reach = 60, children }: { id: SiteId; reach?: number; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ camera }) => { if (ref.current) ref.current.visible = away(id, camera) < reach; });
  return <group ref={ref}>{children}</group>;
}

const sentences = (s: string) => s.split(/(?<=[.?!]) +(?=[A-Z])/);
/** Reading panel for a project in the site's own words, four sentences at most. `more` replaces the end; `code` links the repo instead of the first link. */
export function projectPanel(slug: string, { more, code }: { more?: string; code?: boolean } = {}): Panel {
  const p = projects.find((q) => q.slug === slug);
  if (!p) throw new Error(`No project "${slug}" in content/projects.ts`);
  const tail = more ? sentences(more) : [];
  const body = [...sentences(`${p.novelty} ${p.summary}`).slice(0, 4 - tail.length), ...tail].join(' ');
  const link = code ? undefined : p.links?.[0];
  const href = link?.href ?? (p.repo ? `https://github.com/TinevimboMusingadi/${p.repo}` : undefined);
  return { title: p.title, kicker: [themeLabels[p.themes[0]], p.privateNote].filter(Boolean).join(' · '), body, href, hrefLabel: href && (link?.label ?? 'Code') };
}

/** Backing and post for a Plaque, drawn into the merged mesh at the same place. */
export function plaqueStand(b: Build, p: V3, color: string, w = 1.5, tilt = -0.25) {
  const h = w * 0.36;
  b.rod([p[0], 0, p[2] - 0.12], [p[0], p[1], p[2] - 0.08], 0.045, C.hullDark, 0, 6);
  b.at(p, [tilt, 0, 0], () => { b.add(box(w + 0.12, h + 0.12, 0.05), C.hullDark, 0, [0, 0, -0.04]); b.add(box(w, 0.025, 0.03), color, 1.6, [0, -h / 2 - 0.035, 0]); });
}
export function Plaque({ title, sub, color, position, w = 1.5, tilt = -0.25 }: { title: string; sub: string; color: string; position: V3; w?: number; tilt?: number }) {
  return <Label width={w} height={w * 0.36} res={420} position={position} rotation={[tilt, 0, 0]} lines={[{ text: title, size: 2.3, font: 'display' }, { text: sub, size: 1.35, font: 'mono', color }]} />;
}
/** A row of obstacle circles for a wide object standing at (x, z) and turned by yaw. */
export const row = (x: number, z: number, yaw: number, xs: number[], r: number): Obstacle[] => xs.map((d) => [x + d * Math.cos(yaw), z - d * Math.sin(yaw), r]);
