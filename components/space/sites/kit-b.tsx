'use client';
// Shared by Victories, Library and Life: a geometry kit that merges painted parts into one mesh, and a few cheap self-lit shaders.
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { once } from '../shared/materials';
import { pose } from '../store';

export type V3 = [number, number, number];
export type Paint = string | ((x: number, y: number, z: number) => THREE.Color); // a function paints by the part's own coordinates
const matrix = (p: V3, r: V3, s: number | V3) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));
export const seeded = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const mix = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t)));

/** Collects parts and merges them into one geometry with position, normal, color and aId (which light group a part belongs to). */
export class Kit {
  id = 0;
  private parts: THREE.BufferGeometry[] = [];
  private m = new THREE.Matrix4();
  at(p: V3, r: V3, fn: () => void, s: number | V3 = 1) { const saved = this.m.clone(); this.m.multiply(matrix(p, r, s)); fn(); this.m.copy(saved); }
  add(geo: THREE.BufferGeometry, paint: Paint, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: number | V3 = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo; if (g !== geo) geo.dispose();
    const pos = g.attributes.position, n = pos.count, a = new Float32Array(n * 3), flat = typeof paint === 'string' ? new THREE.Color(paint) : null;
    for (let i = 0; i < n; i++) (flat ?? (paint as Exclude<Paint, string>)(pos.getX(i), pos.getY(i), pos.getZ(i))).toArray(a, i * 3);
    g.applyMatrix4(matrix(p, r, s)).applyMatrix4(this.m);
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('aId', new THREE.BufferAttribute(new Float32Array(n).fill(this.id), 1));
    this.parts.push(g);
  }
  box(w: number, h: number, d: number, c: Paint, p?: V3, r?: V3) { this.add(new THREE.BoxGeometry(w, h, d), c, p, r); }
  cyl(top: number, bottom: number, h: number, c: Paint, p?: V3, r?: V3, seg = 12, open = false) { this.add(new THREE.CylinderGeometry(top, bottom, h, seg, 1, open), c, p, r); }
  ball(rad: number, c: Paint, p?: V3, s?: number | V3, r?: V3, seg = 10) { this.add(new THREE.SphereGeometry(rad, seg, Math.max(4, Math.round(seg * 0.7))), c, p, r, s); }
  torus(rad: number, tube: number, c: Paint, p?: V3, r?: V3, seg = 24, radial = 5, arc = Math.PI * 2) { this.add(new THREE.TorusGeometry(rad, tube, radial, seg, arc), c, p, r); }
  rod(a: V3, b: V3, rad: number, c: Paint, seg = 5) {
    const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), len = d.length(), g = new THREE.CylinderGeometry(rad, rad, len, seg); g.translate(0, len / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); this.add(g, c, a);
  }
  tube(pts: V3[], rad: number, c: Paint, seg = 16, radial = 5) { this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, rad, radial), c); }
  slab(outline: [number, number][], depth: number, c: Paint, p?: V3, r?: V3, s?: number | V3) {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y))), { depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2); this.add(g, c, p, r, s);
  }
  /** Skin over stacked rings of points (each ring counter-clockwise seen from above), closed at the top, faceted. */
  loft(rings: V3[][], c: Paint) {
    const v: number[] = [], n = rings[0].length;
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const a = rings[i][j], b = rings[i][(j + 1) % n], d = rings[i + 1][j], e = rings[i + 1][(j + 1) % n]; v.push(...a, ...b, ...e, ...a, ...e, ...d); }
    const top = rings[rings.length - 1]; for (let j = 1; j < n - 1; j++) v.push(...top[0], ...top[j], ...top[j + 1]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); this.add(g, c);
  }
  build() { const g = mergeGeometries(this.parts, false); this.parts.forEach((p) => p.dispose()); this.parts = []; g.computeBoundingSphere(); return g; }
}
export function useKit(draw: (k: Kit) => void) { const g = useMemo(() => { const k = new Kit(); draw(k); return k.build(); }, [draw]); useEffect(() => () => g.dispose(), [g]); return g; }
export function useKits<K extends string>(draw: () => Record<K, Kit>) {
  const g = useMemo(() => { const out = {} as Record<K, THREE.BufferGeometry>, kits = draw(); for (const k of Object.keys(kits) as K[]) out[k] = kits[k].build(); return out; }, [draw]);
  useEffect(() => () => { (Object.values(g) as THREE.BufferGeometry[]).forEach((x) => x.dispose()); }, [g]); return g;
}
export function useReduced() { return useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []); }
/** Click target for things drawn by a merged mesh: raycast, never drawn. */
export function Hit({ size, position }: { size: V3; position?: V3 }) { return <mesh visible={false} position={position}><boxGeometry args={size} /></mesh>; }

/** Painted matter. A little of its own colour is self-lit, so props read at dusk without lamps. */
export const matter = (flat = false, self = 0.16) => once(`kb-matter${flat}${self}`, () => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.12, flatShading: flat });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * ${self.toFixed(3)};`); };
  m.customProgramCacheKey = () => `kb-matter${self}`; return m;
});

/** Light in up to 12 groups (aId), each with its own level uLit[i]. With climb > 0 the light rises through that many metres as the level goes 0 to 1. */
export function lightMaterial({ additive = true, base = 1, climb = 0, flow = 0 }: { additive?: boolean; base?: number; climb?: number; flow?: number } = {}) {
  return new THREE.ShaderMaterial({
    vertexColors: true, transparent: additive, depthWrite: !additive, side: additive ? THREE.DoubleSide : THREE.FrontSide, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { uT: { value: 0 }, uLit: { value: new Array<number>(12).fill(0) }, uBase: { value: base }, uClimb: { value: climb }, uFlow: { value: flow } },
    vertexShader: `attribute float aId; uniform float uLit[12]; uniform float uT, uBase, uClimb, uFlow; varying vec3 vC;
      void main() { float l = uLit[int(aId + 0.5)]; float up = uClimb > 0.0 ? smoothstep(0.0, 0.22, l * 1.24 - clamp(position.y / uClimb, 0.0, 1.0)) * step(0.001, l) : l;
      vC = color * (uBase + 1.3 * up) * (1.0 + uFlow * sin(position.y * 1.7 - uT * 2.6)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.0);\n#include <colorspace_fragment>\n}`,
  });
}

/** Faceted crystal lit from within. data > 0 adds glints that run through it like stored bits. Takes vertex or instance colours. */
export function crystalMaterial({ opacity = 1, data = 0 }: { opacity?: number; data?: number } = {}) {
  return new THREE.ShaderMaterial({
    vertexColors: true, transparent: opacity < 1, depthWrite: opacity >= 1, uniforms: { uT: { value: 0 }, uO: { value: opacity }, uData: { value: data } },
    vertexShader: `varying vec3 vC, vP, vO; void main() { vC = color; vec4 p = vec4(position, 1.0);
      #ifdef USE_INSTANCING_COLOR
        vC *= instanceColor.rgb;
      #endif
      #ifdef USE_INSTANCING
        p = instanceMatrix * p; vO = position + float(gl_InstanceID) * 3.7;
      #else
        vO = position;
      #endif
      vec4 m = modelViewMatrix * p; vP = m.xyz; gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform float uT, uO, uData; varying vec3 vC, vP, vO;
      void main() { vec3 n = normalize(cross(dFdx(vP), dFdy(vP))), v = normalize(-vP); float f = pow(1.0 - abs(dot(n, v)), 2.0), l = 0.5 + 0.5 * dot(n, normalize(vec3(-0.4, 0.8, 0.5)));
      vec3 c = vC * (0.32 + 0.75 * l * l) + mix(vC, vec3(1.0), 0.55) * f * 0.8;
      if (uData > 0.0) { vec2 q = vec2(floor((vO.x + vO.z) * 16.0), floor(vO.y * 22.0 - uT * 0.9)); float h = fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); c += mix(vC, vec3(1.0), 0.5) * step(0.86, h) * uData; }
      gl_FragColor = vec4(c, uO < 1.0 ? clamp(uO + f * 0.6, 0.0, 1.0) : 1.0);\n#include <colorspace_fragment>\n}`,
  });
}

/* Stars and lines. aMove = swing amplitude (xyz) and phase; rise > 0 makes points loop upwards through that many metres. */
const moving = `attribute vec4 aMove; uniform float uT, uRise, uSpeed; varying vec3 vC; varying float vA;
  vec3 travel() { vec3 p = position + aMove.xyz * sin(uT * 2.3 + aMove.w); vA = 1.0; if (uRise > 0.0) { float k = fract(position.y / uRise + uT * uSpeed); p.y += k * uRise - position.y; vA = smoothstep(0.0, 0.08, k) * (1.0 - smoothstep(0.6, 1.0, k)); } return p; }`;
const starUniforms = (rise: number, speed: number) => ({ uT: { value: 0 }, uRise: { value: rise }, uSpeed: { value: speed }, uPx: { value: 700 } });
export function starMaterial({ rise = 0, speed = 0.05, glyphs = null }: { rise?: number; speed?: number; glyphs?: THREE.Texture | null } = {}) {
  return new THREE.ShaderMaterial({
    vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...starUniforms(rise, speed), uMap: { value: glyphs } }, defines: glyphs ? { GLYPHS: '' } : {},
    vertexShader: `attribute float aSize; uniform float uPx; varying float vG; ${moving}
      void main() { vC = color; vec4 m = modelViewMatrix * vec4(travel(), 1.0); gl_Position = projectionMatrix * m; gl_PointSize = clamp(aSize * uPx * projectionMatrix[1][1] / max(0.1, -m.z), 1.5, 64.0); vG = floor(mod(aMove.w * 97.0, 16.0)); vA *= 0.75 + 0.25 * sin(uT * 3.0 + aMove.w * 31.0); }`,
    fragmentShader: `varying vec3 vC; varying float vA, vG; uniform sampler2D uMap;
      void main() {
      #ifdef GLYPHS
        float a = texture2D(uMap, (vec2(mod(vG, 4.0), floor(vG / 4.0)) + vec2(gl_PointCoord.x, 1.0 - gl_PointCoord.y)) * 0.25).r;
      #else
        float d = length(gl_PointCoord - 0.5) * 2.0, a = max(0.0, 1.0 - d); a = a * a + 1.0 - smoothstep(0.2, 0.45, d);
      #endif
      gl_FragColor = vec4(vC * a * vA, 1.0);\n#include <colorspace_fragment>\n}`,
  });
}
export function lineMaterial(level = 0.45) {
  return new THREE.ShaderMaterial({
    vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...starUniforms(0, 0), uLevel: { value: level } },
    vertexShader: `${moving} void main() { vC = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(travel(), 1.0); }`,
    fragmentShader: `uniform float uLevel; varying vec3 vC; varying float vA; void main() { gl_FragColor = vec4(vC * uLevel * vA, 1.0);\n#include <colorspace_fragment>\n}`,
  });
}
/** Collects vertices for starMaterial (points) or lineMaterial (pairs). */
export class Stars {
  private p: number[] = []; private c: number[] = []; private s: number[] = []; private m: number[] = [];
  add(p: V3, color: THREE.Color, size = 0.05, move: [number, number, number, number] = [0, 0, 0, 0]) { this.p.push(...p); this.c.push(color.r, color.g, color.b); this.s.push(size); this.m.push(...move); }
  build() {
    const g = new THREE.BufferGeometry(), f = (a: number[], n: number) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('aSize', f(this.s, 1)); g.setAttribute('aMove', f(this.m, 4)); g.computeBoundingSphere(); return g;
  }
}

/** Make things once, dispose them with the component. */
export function useOwn<T extends Record<string, { dispose: () => void }>>(make: () => T): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const own = useMemo(make, []);
  useEffect(() => () => { Object.values(own).forEach((x) => x.dispose()); }, [own]); return own;
}
/** Runs the clock (and point scale) of shader materials; holds a pleasant moment when motion is reduced. */
export function useClock(mats: THREE.ShaderMaterial[], still = 4.2) {
  const reduced = useReduced();
  useFrame(({ clock, gl }) => { const t = reduced ? still : clock.elapsedTime; for (const m of mats) { m.uniforms.uT.value = t; if (m.uniforms.uPx) m.uniforms.uPx.value = gl.domElement.height / 2; } });
}
/** The visitor in the local frame of `ref`, refreshed by calling the returned function inside useFrame. */
export function useVisitor(ref: RefObject<THREE.Object3D | null>) {
  const v = useRef(new THREE.Vector3(0, 0, 999));
  return () => { v.current.set(pose.x, pose.y, pose.z); return ref.current ? ref.current.worldToLocal(v.current) : v.current; };
}
/** Quietly rise from a to b between lo and hi. */
export const ramp = (lo: number, hi: number, v: number) => { const t = Math.max(0, Math.min(1, (v - lo) / (hi - lo))); return t * t * (3 - 2 * t); };
