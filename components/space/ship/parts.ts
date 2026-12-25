// Geometry of the Nyenyedzi, shared by the wreck, its interior and the crash film. Ship frame = world frame of the wreck:
// nose +z, tail -z, +y up. Two long booms cradle a slim body and carry two crescent radiator sails, like a sea bird with raised wings.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { C, hull, once } from '../shared/materials';
import { terrain } from '../world';

const PI = Math.PI, N = 2.5, RIM = 3, TOP = 6.1;
export const CANOPY = { half: 0.5, r: 4 } as const; // the glazed wedge around -z, from r = 4 out to the rim
/** The wreck leans to starboard and onto its nose; the deck inside stays level. */
export const lean = (x: number, z: number) => -0.045 * x - 0.03 * z;
/** Plan radius of the body; th runs from +z towards +x. */
export const hullR = (th: number) => { const c = Math.cos(th); return 1 / Math.hypot(Math.sin(th) / 12, c / (c > 0 ? 16.4 : 15.4)); };
const spine = (r: number, th: number, R: number) => 0.7 * Math.exp(-((r * Math.sin(th)) ** 2) / 2) * Math.max(0, 1 - r / R);
/** Height of the upper skin above the ground at plan radius r (before the lean). */
export const skinY = (r: number, th: number) => { const R = hullR(th), k = Math.min(1, r / R); return RIM + TOP * Math.pow(1 - Math.pow(k, N), 1 / N) + spine(r, th, R); };
/** Point on the skin: phi 0 = top, PI/2 = rim, beyond = belly. */
export function skin(th: number, phi: number, out: THREE.Vector3, k = 1) {
  const R = hullR(th); let r: number, y: number;
  if (phi <= PI / 2) { r = R * Math.pow(Math.sin(phi), 2 / N); y = RIM + TOP * k * Math.pow(Math.max(0, Math.cos(phi)), 2 / N) + spine(r, th, R); r *= k; }
  else { const s = phi - PI / 2; r = R * k * (1 - 0.22 * s * s); y = RIM - s * 5.2; }
  return out.set(Math.sin(th) * r, y, Math.cos(th) * r);
}
export const BREACH = { th: 0.72, phi: 1.05 };
export const breachAt = (() => { const p = skin(BREACH.th, BREACH.phi, new THREE.Vector3()); p.y += lean(p.x, p.z); return p; })();

type Tint = string | ((u: number, v: number, x: number, y: number, z: number) => string);
const cols = new Map<string, THREE.Color>();
const col = (h: string) => { let c = cols.get(h); if (!c) cols.set(h, (c = new THREE.Color(h))); return c; };
/** Un-index, colour each face, and give it box-projected uvs (1 tile = 4 m) so everything can be merged. Consumes the input. */
export function paint(geo: THREE.BufferGeometry, tint: Tint, { flat = false, gain = 1, keepUv = false } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo; if (g !== geo) geo.dispose();
  if (flat) g.computeVertexNormals();
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  const p = g.getAttribute('position'), t = g.getAttribute('uv'), n = p.count, c = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), f = new THREE.Vector3();
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); d.fromBufferAttribute(p, i + 2);
    f.copy(b).sub(a).cross(d.clone().sub(a)); const nx = Math.abs(f.x), ny = Math.abs(f.y), nz = Math.abs(f.z);
    const k = col(typeof tint === 'string' ? tint : tint(t ? (t.getX(i) + t.getX(i + 1) + t.getX(i + 2)) / 3 : 0, t ? (t.getY(i) + t.getY(i + 1) + t.getY(i + 2)) / 3 : 0, (a.x + b.x + d.x) / 3, (a.y + b.y + d.y) / 3, (a.z + b.z + d.z) / 3));
    for (let j = i; j < i + 3; j++) {
      c[j * 3] = k.r * gain; c[j * 3 + 1] = k.g * gain; c[j * 3 + 2] = k.b * gain;
      const x = p.getX(j), y = p.getY(j), z = p.getZ(j);
      if (nx >= ny && nx >= nz) { uv[j * 2] = z / 4; uv[j * 2 + 1] = y / 4; } else if (ny >= nz) { uv[j * 2] = x / 4; uv[j * 2 + 1] = z / 4; } else { uv[j * 2] = x / 4; uv[j * 2 + 1] = y / 4; }
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  if (!keepUv || !t) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
export function merge(list: THREE.BufferGeometry[]) { const g = mergeGeometries(list)!; list.forEach((x) => x.dispose()); g.computeBoundingSphere(); return g; }
export function leaning(g: THREE.BufferGeometry) { const p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + lean(p.getX(i), p.getZ(i))); p.needsUpdate = true; g.computeBoundingSphere(); return g; }
/** Parametric surface, uv = (u, v). */
export function surf(n: number, m: number, f: (u: number, v: number, out: THREE.Vector3) => void) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], o = new THREE.Vector3();
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { f(i / n, j / m, o); pos.push(o.x, o.y, o.z); uv.push(i / n, j / m); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Part of a surface of revolution: profile of [r, y], th from +z towards +x. */
export const arc = (profile: [number, number][], th0: number, th1: number, n: number) => surf(n, profile.length - 1, (u, v, o) => {
  const [r, y] = profile[Math.round(v * (profile.length - 1))], th = th0 + (th1 - th0) * u; o.set(Math.sin(th) * r, y, Math.cos(th) * r);
});
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Eu = new THREE.Euler(), ONE = new THREE.Vector3(1, 1, 1);
export const place = <T extends THREE.BufferGeometry>(g: T, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => { g.applyMatrix4(M.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(Eu.set(rx, ry, rz, 'YXZ')), ONE)); return g; };
export const box = (w: number, h: number, d: number, x: number, y: number, z: number, tint: Tint, ry = 0, rx = 0, rz = 0, gain = 1) => paint(place(new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz), tint, { gain });
type V3 = [number, number, number];
const v = (p: V3) => new THREE.Vector3(...p);
export const tube = (pts: V3[], r: number, tint: Tint, seg = 14, sides = 5, gain = 1) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(v)), seg, r, sides), tint, { gain });
/** Tapered tube along a curve; `up` must never be parallel to it. */
function loft(c: THREE.Curve<THREE.Vector3>, n: number, m: number, rad: (t: number) => number, up: V3 = [0, 1, 0], squash = 1) {
  const P = new THREE.Vector3(), T = new THREE.Vector3(), S = new THREE.Vector3(), U = new THREE.Vector3(), Y = v(up);
  return surf(n, m, (t, k, o) => { c.getPoint(t, P); c.getTangent(t, T); S.crossVectors(Y, T).normalize(); U.crossVectors(T, S); const r = rad(t), a = k * PI * 2; o.copy(P).addScaledVector(S, Math.cos(a) * r).addScaledVector(U, Math.sin(a) * r * squash); });
}

// ---------- body, booms, sails ----------
const WHITE = '#ffffff', LOW = '#59617a', SCAR = '#8d8791', STRIPE = '#ff8a4a';
const dent = (x: number, z: number) => Math.exp(-((x - 7) ** 2 + (z - 11) ** 2) / 34) * (Math.sin(x * 2.1 + z) * 0.24 + Math.sin(z * 2.7 - x * 1.3) * 0.2 - 0.12);
const cell = (k: number, m: number) => (Math.floor(k * m) + 0.5) / m; // both triangles of a quad get one colour
export function body(n: number, m: number, damaged: boolean) {
  return paint(surf(n, m, (u, k, o) => { skin(u * PI * 2, k * (PI / 2 + 1), o); if (damaged) o.y += dent(o.x, o.z); }), (_, k) => { const q = cell(k, m); return q > 0.72 ? LOW : q > 0.655 ? STRIPE : WHITE; });
}
function boomCurve(side: 1 | -1, damaged: boolean) {
  const pts: V3[] = damaged && side > 0
    ? [[8.9, 5.2, -14.2], [9.8, 4.7, -10], [12.1, 3.7, 0], [10, 2.5, 8], [6.6, -0.2, 15.2]]
    : [[8.9, 5.3, -14.2], [9.8, 5, -10], [12.1, 4.3, 0], [10, 3.7, 8], [6.6, 3, 15.2]];
  return new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x * side, y, z)));
}
const boomR = (t: number) => (t < 0.45 ? 1.5 + 0.75 * Math.sin((t / 0.45) * (PI / 2)) : 0.06 + 2.19 * Math.pow(Math.cos(((t - 0.45) / 0.55) * (PI / 2)), 0.8));
function boom(side: 1 | -1, n: number, m: number, damaged: boolean) {
  const torn = damaged && side > 0;
  return paint(loft(boomCurve(side, damaged), n, m, (t) => boomR(t) * (torn && t > 0.55 ? 1 + Math.sin(t * 70) * 0.05 : 1), [0, 1, 0], 0.88),
    (t0, a0) => { const t = cell(t0, n), a = cell(a0, m); return Math.abs(t - 0.2) < 0.026 ? STRIPE : a > 0.55 && a < 0.95 ? LOW : damaged && t > 0.86 ? SCAR : WHITE; });
}
interface Sail { L: [V3, V3, V3]; T: [V3, V3, V3]; end: number; hot: number; up: V3 }
const WHOLE: Sail = { L: [[4.6, 8, 0], [0.5, 20, -3], [12, 25, -19]], T: [[10, 5.6, -9.5], [16.5, 12, -11], [12, 25, -19]], end: 1, hot: 0.55, up: [1, 0, 0] };
const SNAPPED: Sail = { ...WHOLE, end: 0.4, hot: 1 };
const FALLEN: Sail = { L: [[6.6, 14.6, -5.4], [16, 15.5, -1], [15, 0.4, -5]], T: [[13.2, 11.6, -11.6], [15.6, 9, -11.5], [15, 0.4, -5]], end: 1, hot: 0.3, up: [0, 0, 1] };
const bez = (p: [V3, V3, V3]) => new THREE.QuadraticBezierCurve3(v(p[0]), v(p[1]), v(p[2]));
function sail(s: Sail, side: 1 | -1, n: number) {
  const L = bez(s.L), T = bez(s.T), a = new THREE.Vector3(), b = new THREE.Vector3(), broken = s.end < 1;
  const skinG = surf(n, 10, (t, u, o) => {
    const jag = broken ? s.end + (Math.sin(u * 23) * 0.05 + Math.sin(u * 51) * 0.03) : 1, k = t * jag;
    L.getPoint(k, a); T.getPoint(k, b); o.lerpVectors(a, b, u); o.x += Math.sin(u * PI) * Math.sin(Math.min(1, k + 0.15) * PI) * 0.9; o.x *= side;
  });
  const h = `#${new THREE.Color(s.hot, s.hot, s.hot).getHexString()}`;
  const cut = (c: THREE.QuadraticBezierCurve3) => (broken ? new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map((k) => c.getPoint(k * s.end))) : c);
  const edge = (c: THREE.QuadraticBezierCurve3, r0: number) => { const g = loft(cut(c), n, 7, (t) => r0 * (1 - t * (broken ? 0.3 : 0.8)), s.up); if (side < 0) g.scale(-1, 1, 1); g.computeVertexNormals(); return paint(g, WHITE); };
  return { skin: paint(skinG, h, { keepUv: true }), spars: [edge(L, 0.42), edge(T, 0.2)] };
}
function bell(side: 1 | -1) {
  return paint(place(new THREE.LatheGeometry([[1.45, 0], [1.15, 0.6], [1.0, 1], [1.35, 2], [1.75, 3.6], [1.62, 3.6], [1.2, 2], [0.8, 1]].map(([x, y]) => new THREE.Vector2(x, y)), 22), 8.75 * side, 5.35, -14, -PI / 2), '#3a4152');
}
/** Warm portholes along the outside of a boom, following its curve. */
function portholes(side: 1 | -1, damaged: boolean, gain: number) {
  const c = boomCurve(side, damaged), out: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 13; i++) {
    const t = 0.3 + i * 0.033, p = c.getPoint(t), d = c.getTangent(t), dark = damaged && (side > 0 ? i % 3 !== 0 : i % 5 === 2);
    out.push(box(0.12, 0.34, 0.42, p.x + side * boomR(t) * 0.83, p.y + boomR(t) * 0.5, p.z, dark ? '#0b0f1c' : '#ffc98a', Math.atan2(d.x, d.z), 0, 0, dark ? 1 : gain));
  }
  return out;
}
export const canopyPatch = (k = 1) => surf(14, 12, (u, t, o) => {
  const th = PI - CANOPY.half + u * 2 * CANOPY.half, p0 = Math.asin(Math.pow(CANOPY.r / hullR(th), N / 2)); skin(th, p0 + (PI / 2 - p0) * t, o, k);
});

// ---------- materials ----------
export const clock = { value: 0 };
export const heat = { value: 0 }; // entry heating of the flying ship
const f3 = (p: THREE.Vector3) => `vec3(${p.x.toFixed(3)},${p.y.toFixed(3)},${p.z.toFixed(3)})`;
function skinMat(wreck: boolean) {
  const m = (hull() as THREE.MeshStandardMaterial).clone(); m.vertexColors = true; m.side = THREE.DoubleSide; m.metalness = 0.15; m.emissive.set('#161c30'); m.emissiveIntensity = 0.55;
  m.onBeforeCompile = (s) => {
    s.uniforms.uHeat = heat;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; uniform float uHeat;');
    if (wreck) s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      float py = vP.y + .045 * vP.x + .03 * vP.z;
      if (abs(vP.x) < 2.4 && vP.y < 4.95 && vP.y > .3 && vP.z > 8.) discard;
      if (vP.z < 0. && py > 3. && abs(atan(vP.x, -vP.z)) < ${CANOPY.half.toFixed(3)} && length(vP.xz) > ${CANOPY.r.toFixed(2)} && abs(vP.x) < 8.) discard;
      vec3 bq = vP - ${f3(breachAt)};
      float bd = length(bq * vec3(1., 1.15, .85)) - 2.4 - sin(vP.x * 3.1 + vP.y * 2.) * .32 - sin(vP.z * 4.3 - vP.y * 3.) * .24 - sin(vP.x * 9. + vP.z * 7.) * .1;
      if (bd < 0.) discard;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float soot = smoothstep(4.5, 0., bd) * .8;
      float streak = .5 + .5 * sin(vP.x * 5. + sin(vP.z * .7) * 1.5) * sin(vP.x * 2.3 + 1.);
      soot = max(soot, smoothstep(4., 17., vP.z) * streak * .62);
      diffuseColor.rgb *= mix(vec3(1.), vec3(.13, .1, .1), soot);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.7, .5, .13) * exp(-bd * 4.5);');
    else s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(2.4, .7, .18) * uHeat * smoothstep(-6., 16., vP.z - vP.y * .6);');
  };
  m.customProgramCacheKey = () => `nyenyedzi${wreck}`; return m;
}
export const wreckSkin = () => once('nyWreck', () => skinMat(true));
export const flySkin = () => once('nyFly', () => skinMat(false));
export const metal = () => once('nyMetal', () => { const m = (hull() as THREE.MeshStandardMaterial).clone(); m.vertexColors = true; m.side = THREE.DoubleSide; m.metalness = 0.2; m.emissive.set('#101624'); m.emissiveIntensity = 0.6; return m; });
export const lit = () => once('nyLit', () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
/** Radiator sails: heat pipes still glow near the root, coolant veins flicker further out. Colour carries how hot the piece is. */
export const sailMat = () => once('nySail', () => {
  const m = new THREE.MeshStandardMaterial({ color: '#4a5478', roughness: 0.5, metalness: 0.2, side: THREE.DoubleSide, emissive: '#0e1430' }); m.defines = { ...m.defines, USE_UV: '' };
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = clock;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 color; varying float vHot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHot = color.r;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHot; uniform float uT;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float pipe = smoothstep(.09, .02, abs(fract(vUv.y * 8.) - .5)), cross_ = smoothstep(.06, .01, abs(fract(vUv.x * 16.) - .5));
      float beat = .55 + .45 * sin(uT * 1.7 - vUv.x * 14.) * step(.12, fract(sin(floor(uT * 7.)) * 43.7));
      totalEmissiveRadiance += vec3(1.5, .42, .12) * (pipe * 1.1 + .16) * exp(-vUv.x * 3.6) * (.5 + vHot) + vec3(.12, .62, .95) * (pipe * .55 + cross_ * .16) * beat * (1. - vHot * .5) * smoothstep(.05, .5, vUv.x);`);
  };
  m.customProgramCacheKey = () => 'nyenyedziSail'; return m;
});

// ---------- the flying ship ----------
/** Light, undamaged model for the film: about 7k triangles, three draw calls (skin, sails, lights). */
export function buildFlying() {
  const l = sail(WHOLE, -1, 16), r = sail(WHOLE, 1, 16);
  const lights = [paint(canopyPatch(1.006), '#d98a48', { gain: 0.8 }), ...portholes(1, false, 1.5), ...portholes(-1, false, 1.5),
    ...[1, -1].map((s) => paint(place(new THREE.CircleGeometry(1.15, 18), 8.75 * s, 5.35, -15.4, 0, PI), C.plasma, { gain: 2 }))];
  // window frames over the lit canopy
  const DARK = '#3b4256';
  const o = new THREE.Vector3(), glaze = (u: number, t: number): V3 => { const th = PI - CANOPY.half + u * 2 * CANOPY.half, p0 = Math.asin(Math.pow(CANOPY.r / hullR(th), N / 2)); skin(th, p0 + (PI / 2 - p0) * t, o, 1.012); return [o.x, o.y, o.z]; };
  const line = (f: (k: number) => V3) => Array.from({ length: 9 }, (_, i) => f(i / 8));
  const frames = [...[0, 0.2, 0.4, 0.6, 0.8, 1].map((u) => tube(line((k) => glaze(u, k)), u % 1 ? 0.13 : 0.26, DARK, 10, 4)), ...[0, 0.3, 0.55, 0.78, 1].map((t) => tube(line((k) => glaze(k, t)), t % 1 ? 0.11 : 0.26, DARK, 10, 4))];
  return { skin: merge([body(48, 18, false), ...frames, boom(1, 24, 12, false), boom(-1, 24, 12, false), bell(1), bell(-1), ...l.spars, ...r.spars]), sails: merge([l.skin, r.skin]), lights: merge(lights) };
}

// ---------- the wreck ----------
export function buildWreck() {
  const whole = sail(WHOLE, -1, 28), snapped = sail(SNAPPED, 1, 14), fallen = sail(FALLEN, 1, 22);
  const skinG = leaning(merge([body(96, 34, true), boom(1, 44, 18, true), boom(-1, 44, 18, true), ...whole.spars, ...snapped.spars, ...fallen.spars]));
  const sails = leaning(merge([whole.skin, snapped.skin, fallen.skin]));

  const DARK = '#3b4256', o = new THREE.Vector3();
  const trail = (f: (t: number, p: THREE.Vector3) => void, n = 10): V3[] => Array.from({ length: n + 1 }, (_, i) => { f(i / n, o); return [o.x, o.y, o.z] as V3; });
  const leanParts: THREE.BufferGeometry[] = [bell(-1)];
  // canopy frame
  for (let i = 0; i <= 4; i++) { const th = PI - CANOPY.half + (i / 4) * 2 * CANOPY.half, p0 = Math.asin(Math.pow(CANOPY.r / hullR(th), N / 2)); leanParts.push(tube(trail((t, p) => skin(th, p0 + (PI / 2 - p0) * t, p, 1.004)), i % 4 ? 0.09 : 0.2, DARK)); }
  for (const f of [0, 0.4, 0.72, 1]) leanParts.push(tube(trail((t, p) => { const th = PI - CANOPY.half + t * 2 * CANOPY.half, p0 = Math.asin(Math.pow(CANOPY.r / hullR(th), N / 2)); skin(th, p0 + (PI / 2 - p0) * f, p, 1.004); }), f % 1 ? 0.08 : 0.2, DARK));
  // ribs and cables showing through the breach, and torn plates curling out around it
  for (let i = 0; i < 5; i++) leanParts.push(tube(trail((t, p) => skin(BREACH.th - 0.3 + i * 0.15, 0.68 + t * 0.75, p, 0.94)), 0.13, '#2a2f3f'));
  for (let i = 0; i < 2; i++) leanParts.push(tube(trail((t, p) => skin(BREACH.th - 0.4 + t * 0.8, 0.92 + i * 0.28, p, 0.92)), 0.1, '#2a2f3f'));
  for (let i = 0; i < 4; i++) leanParts.push(tube(trail((t, p) => { skin(BREACH.th - 0.2 + i * 0.13, 0.9 + t * 0.42, p, 0.97); p.y -= Math.sin(t * PI) * (0.5 + i * 0.16); p.x += 0.25; }), 0.045, i % 2 ? '#d0572b' : '#20242f', 10, 4));
  const ctr = skin(BREACH.th, BREACH.phi, new THREE.Vector3()), nrm = new THREE.Vector3(Math.sin(BREACH.th) * 0.72, 0.7, Math.cos(BREACH.th) * 0.72).normalize();
  const e1 = new THREE.Vector3(Math.cos(BREACH.th), 0, -Math.sin(BREACH.th)), e2 = new THREE.Vector3().crossVectors(nrm, e1);
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * PI * 2 + (i % 3) * 0.13, w = 0.9 + (i % 4) * 0.2, l = 0.35 + ((i * 7) % 5) * 0.17;
    const at = (ang: number, r: number, up: number) => ctr.clone().addScaledVector(e1, Math.cos(ang) * r).addScaledVector(e2, Math.sin(ang) * r).addScaledVector(nrm, up);
    leanParts.push(paint(surf(2, 4, (u, t, q) => q.copy(at(a + (u - 0.5) * w * (1 - t * 0.6) * 0.8, 2.75 - Math.sin(t * 1.4) * 0.5, -0.35 + t * t * l + t * 0.25))), SCAR));
  }
  // the bent mast and its dish; ragged stump where the starboard engine tore off
  leanParts.push(tube([[-2.2, 8.4, 3], [-2.3, 10.4, 3], [-1.7, 12, 3.2], [-0.2, 12.9, 3.7]], 0.09, '#9aa2b4'), paint(place(new THREE.SphereGeometry(0.95, 16, 6, 0, PI * 2, 0, 1.1), 0.1, 12.6, 4.1, 2.2, 0.6), '#aab1c2'));
  for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2, k = 0.5 + ((i * 5) % 4) * 0.35; leanParts.push(box(0.55, 0.08, k * 1.6, 8.9 + Math.cos(a) * 1.35, 5.2 + Math.sin(a) * 1.2, -14.3 - k * 0.7, '#4b4650', 0, Math.sin(a) * 0.3, a + PI / 2)); }
  const dark: THREE.BufferGeometry[] = [leaning(merge(leanParts))];
  // hatch portal: a solid collar with a square opening, and the ramp
  const sh = new THREE.Shape([[-3.7, -0.6], [3.7, -0.6], [3.7, 4.7], [2.9, 6.05], [-2.9, 6.05], [-3.7, 4.7]].map(([x, y]) => new THREE.Vector2(x, y)));
  sh.holes.push(new THREE.Path([[-2.05, 0.8], [-2.05, 4.6], [2.05, 4.6], [2.05, 0.8]].map(([x, y]) => new THREE.Vector2(x, y))));
  dark.push(paint(place(new THREE.ExtrudeGeometry(sh, { depth: 3.8, bevelEnabled: false }), 0, 0, 13.4), (_, __, x, y) => (Math.abs(x) < 2.1 && y < 4.7 ? '#2b3040' : '#8b93a8')));
  const tiltR = Math.atan2(1.2, 6.5), L = Math.hypot(1.2, 6.5);
  dark.push(box(3.7, 0.18, L, 0, 0.6 - 0.09, 19.75, '#6d7488', 0, tiltR));
  for (let i = 1; i < 12; i++) { const z = 16.5 + i * 0.54; dark.push(box(3.1, 0.03, 0.07, 0, 1.2 - ((z - 16.5) * 1.2) / 6.5 + 0.01, z, '#2c3142', 0, tiltR)); }
  dark.push(tube([[-1.6, 0.9, 17.4], [-1.6, 0, 18.2]], 0.1, '#2b3040', 2), tube([[1.6, 0.9, 17.4], [1.6, 0, 18.2]], 0.1, '#2b3040', 2));
  // plates half buried in the bank
  for (const [x, z, ry, rx, rz, w] of [[14.6, 5, 0.4, 0.5, 0.2, 2.4], [15.4, -1.5, 1.1, -0.6, 0.5, 1.7], [-14.8, 4, -0.5, 0.45, -0.3, 2], [-14.4, -6, 0.9, 0.7, 0, 1.6], [10.6, 11.6, 0.6, 0.9, 0.2, 1.8]]) dark.push(box(w, 0.09, w * 1.3, x, 1.1, z, '#8d93a5', ry, rx, rz));

  const glowL: THREE.BufferGeometry[] = [...portholes(1, true, 1.4), ...portholes(-1, true, 1.7), paint(place(new THREE.CircleGeometry(1.15, 18), -8.75, 5.35, -15.4, 0, PI), C.plasma, { gain: 0.55 }), paint(place(new THREE.CircleGeometry(1.35, 14), 8.9, 5.2, -14.15, 0, PI), '#ff6a2a', { gain: 1.2 }), box(0.16, 0.16, 0.16, -0.2, 13, 3.7, '#ff4030', 0, 0, 0, 2)];
  const glow = [leaning(merge(glowL)), box(4.3, 0.09, 0.06, 0, 4.7, 17.22, '#ffb870', 0, 0, 0, 1.7), box(0.09, 3.6, 0.06, -2.15, 2.85, 17.22, '#ffb870', 0, 0, 0, 1.7), box(0.09, 3.6, 0.06, 2.15, 2.85, 17.22, '#ffb870', 0, 0, 0, 1.7),
    ...[-1.78, 1.78].map((x) => box(0.07, 0.05, L, x, 0.62, 19.75, '#58e1ff', 0, tiltR, 0, 1.2))];

  // earth thrown up around the hull. It never leaves r = 17.7 and stays clear of the ramp.
  const n = 132, bump = (x: number, z: number) => 0.5 + 0.28 * Math.sin(x * 0.9 + z * 0.6) + 0.2 * Math.sin(x * 2.3 - z * 1.7);
  const bank = surf(n, 8, (u, k, q) => {
    const th = u * PI * 2, r = 11.2 + k * (5.6 + 0.45 * Math.sin(th * 7) + 0.4 * Math.sin(th * 17 + 1)), x = Math.sin(th) * r, z = Math.cos(th) * r;
    const clear = z > 0 ? Math.min(1, Math.max(0, (Math.abs(x) - 3.4) / 1.8)) : 1, nose = Math.exp(-((x - 7) ** 2 + (z - 13.2) ** 2) / 9) * 1.9;
    const h = (0.9 + (x > 0 ? 0.55 : 0) + bump(x, z) * 0.9) * Math.sin(Math.min(1, (1 - k) * 1.5) * (PI / 2)) + nose * (1 - k ** 3);
    q.set(x, terrain(x, z) - 0.2 + h * clear * (k > 0.99 ? 0 : 1), z);
  });
  const rocks = [paint(bank, '#8a4632', { flat: true })];
  for (let i = 0; i < 46; i++) {
    const th = 0.35 + ((i * 0.618) % 1) * (PI * 2 - 0.7), r = 14 + ((i * 0.37) % 1) * 3, x = Math.sin(th) * r, z = Math.cos(th) * r, s = 0.16 + ((i * 0.71) % 1) * 0.42;
    rocks.push(paint(place(new THREE.IcosahedronGeometry(s, 0), x, terrain(x, z) + (17.7 - r) * 0.42, z, i, i * 2), i % 3 ? C.rock : '#8a4632', { flat: true }));
  }
  return { skin: skinG, sails, dark: merge(dark), glow: merge(glow), dirt: merge(rocks), canopy: leaning(canopyPatch()),
    fire: leaning(surf(10, 10, (u, t, q) => { skin(BREACH.th - 0.42 + u * 0.84, 0.6 + t * 0.9, q, 0.88); })) };
}
export type Parts = Record<string, THREE.BufferGeometry>;
export const drop = (p: Parts) => Object.values(p).forEach((g) => g.dispose());
