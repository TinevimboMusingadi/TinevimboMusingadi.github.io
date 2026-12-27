'use client';
// Planet materials: Lambert with small patches (so fog, lights and tone mapping keep working) and a few tiny particle shaders.
import * as THREE from 'three';
import { hull, once } from '../shared/materials';
import { rng } from './layout';

/** Shared by every shader here; Planet.tsx writes them once per frame. */
export const uniforms = { uTime: { value: 6 }, uPose: { value: new THREE.Vector3(0, 0, 999) }, uFoot: { value: 0 }, uPx: { value: 800 }, uStill: { value: 0 }, uSoil: { value: 0 } };

function patched(key: string, params: THREE.MeshLambertMaterialParameters, vert: [head: string, body: string], frag: [head: string, at: string, body: string]) {
  return once(`planet/${key}`, () => {
    const m = new THREE.MeshLambertMaterial(params);
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uTime; uniform vec3 uPose;\n${vert[0]}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${vert[1]}`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uTime;\n${frag[0]}`).replace(`#include <${frag[1]}>`, `#include <${frag[1]}>\n${frag[2]}`);
    };
    m.customProgramCacheKey = () => `planet/${key}`; // the patch closure looks the same for all of them
    return m;
  });
}

function canvas(size: number, draw: (c: CanvasRenderingContext2D) => void, srgb: boolean) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size; draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** Dust grain, pebbles and faint wind ripples; tiles every 7 m. */
const grain = () => canvas(256, (c) => {
  const r = rng(5), im = c.createImageData(256, 256), T = (Math.PI * 2) / 256;
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const w = Math.sin((y * 9 + x * 2) * T + Math.sin(x * 3 * T) * 1.6 + Math.sin(y * 2 * T) * 1.2), v = 212 + w * 16 + (r() - 0.5) * 46, i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  c.putImageData(im, 0, 0);
  for (let i = 0; i < 90; i++) { const x = 6 + r() * 244, y = 6 + r() * 244, s = 0.8 + r() * 2.6; c.fillStyle = 'rgba(30,18,28,.5)'; c.beginPath(); c.arc(x + 1, y + 1.4, s, 0, 7); c.fill(); c.fillStyle = 'rgba(255,240,230,.6)'; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); }
}, true);
/** Cracks between wrapped random cells: bright where two cells meet. */
const cracks = () => canvas(256, (c) => {
  const r = rng(31), G = 7, pts = Array.from({ length: G * G }, () => [r(), r()]), im = c.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = (x / 256) * G, v = (y / 256) * G, iu = Math.floor(u), iv = Math.floor(v); let a = 9, b = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const p = pts[((iv + j + G) % G) * G + ((iu + i + G) % G)], d = Math.hypot(iu + i + p[0] - u, iv + j + p[1] - v); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    const e = Math.max(0, 1 - (b - a) / 0.16), k = (y * 256 + x) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 255 * e * e; im.data[k + 3] = 255;
  }
  c.putImageData(im, 0, 0);
}, false);

/** Photographed soil takes the place of the painted grain once it has loaded. Only its light and dark are used, so the planet keeps its own rust. */
function realGround(m: THREE.MeshLambertMaterial) {
  const get = (f: string) => new THREE.TextureLoader().loadAsync(`/space/real/${f}`).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; });
  Promise.all([get('ground-color.webp'), get('ground-normal.webp')]).then(([c, n]) => { c.colorSpace = THREE.SRGBColorSpace; m.map = c; m.normalMap = n; m.normalScale.set(1.3, 1.3); uniforms.uSoil.value = 1; m.needsUpdate = true; }, () => {});
  return m;
}
const ground = () => patched('ground', { vertexColors: true, map: once('planet/tex', () => new THREE.MeshBasicMaterial({ map: grain(), alphaMap: cracks() })).map, emissive: '#ff5a1c', emissiveMap: (once('planet/tex', () => new THREE.MeshBasicMaterial())).alphaMap },
  ['attribute float aHeat; varying float vHeat; varying vec2 vXZ;', 'vHeat = aHeat; vXZ = position.xz;'],
  ['varying float vHeat; varying vec2 vXZ; uniform float uSoil;', 'emissivemap_fragment', 'totalEmissiveRadiance *= vHeat * (2.3 + 0.8 * sin(uTime * 0.9 + vXZ.x * 0.35 + sin(vXZ.y * 0.3) * 2.0)); totalEmissiveRadiance += vec3(0.16, 0.03, 0.008) * vHeat; if (uSoil > 0.5) { float grit = dot(texture2D(map, vMapUv).rgb, vec3(0.3, 0.6, 0.1)) / 0.0815; diffuseColor.rgb = vColor.rgb * min(0.12 + grit * 0.55, 1.8); }']);
export const groundMat = () => once('planet/ground-real', () => realGround(ground()));
/** Rock with rust-coloured dust settled on whatever faces up. */
export const rockMat = (smooth = false) => patched(`rock${smooth}`, { flatShading: !smooth, side: THREE.FrontSide }, ['', ''],
  ['', 'normal_fragment_maps', `float up = dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.105, 0.06), smoothstep(0.45, 0.95, up) * ${smooth ? '0.35' : '0.6'});`]);
/** Lit from inside: bright at the root and at grazing angles. */
export const crystalMat = () => patched('crystal', { flatShading: true }, ['varying float vTall;', 'vTall = position.y;'],
  ['varying float vTall;', 'emissivemap_fragment', 'float rim = 1.0 - abs(dot(normal, normalize(vViewPosition))); totalEmissiveRadiance += diffuseColor.rgb * (0.16 + 0.75 * rim * rim + 0.55 * (1.0 - vTall) * (0.8 + 0.2 * sin(uTime * 0.7)));']);
/** Plants sway in the thin wind and wake up as the visitor comes near. */
export const plantMat = () => patched('plant', { vertexColors: true, side: THREE.DoubleSide },
  ['attribute float aGlow; varying float vGlow; uniform float uStill;', `vec2 root = instanceMatrix[3].xz; float phase = root.x * 0.7 + root.y * 0.4;
    float near = 1.0 - smoothstep(2.0, 11.0, distance(root, uPose.xz)); float bend = position.y * position.y * (1.0 - uStill);
    transformed.xz += vec2(sin(uTime * 1.1 + phase), cos(uTime * 0.83 + phase * 1.3)) * bend * (0.05 + 0.05 * near);
    vGlow = aGlow * (0.5 + 0.12 * sin(uTime * 0.8 + phase) + 1.7 * near);`],
  ['varying float vGlow;', 'emissivemap_fragment', 'totalEmissiveRadiance += diffuseColor.rgb * vGlow;']);

/** The shared painted hull, but tinted by vertex colour for scorch marks and seen from both sides. */
export const wreckHull = () => once('planet/hull', () => { const m = hull().clone(); m.vertexColors = true; m.side = THREE.DoubleSide; return m; });
export const wreckDark = () => once('planet/dark', () => new THREE.MeshLambertMaterial({ color: '#39343f', flatShading: true, side: THREE.DoubleSide }));
export const hotMat = () => once('planet/hot', () => new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff7a3c').multiplyScalar(1.7), side: THREE.DoubleSide }));
export const horizonMat = () => once('planet/horizon', () => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));
export const beaconMat = () => once('planet/beacon', () => new THREE.MeshBasicMaterial({ color: '#ffffff' }));

const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const shader = (key: string, vertexShader: string, fragmentShader: string, additive: boolean) => once(`planet/${key}`, () => new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
const V = 'uniform float uTime, uFoot, uPx; uniform vec3 uPose; varying vec3 vColor; varying float vA;\n';
const SIZE = 'gl_PointSize = clamp(size * uPx * projectionMatrix[1][1] / max(0.1, -mv.z), 0.0, 90.0);';
const DOT = `varying vec3 vColor; varying float vA; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = max(0.0, 1.0 - d); gl_FragColor = vec4(vColor * (a * a * vA + smoothstep(0.35, 0.0, d) * vA * 0.8), 1.0);\n${END}\n}`;
/** Halo on each beacon; light runs outward along the trail. */
export const haloMat = () => shader('halo', `${V}attribute vec4 aTint; void main() { vColor = aTint.rgb; float w = sin(aTint.a * 0.22 - uTime * 1.8) * 0.5 + 0.5; vA = 0.38 + 0.6 * w * w * w; vec4 mv = modelViewMatrix * vec4(position, 1.0); float size = 0.75 + 0.35 * w; ${SIZE} gl_Position = projectionMatrix * mv; }`, DOT, true);
/** Spores live in a 56 m box that wraps round the visitor, so a few hundred fill the whole planet. None drift inside the ship. */
export const sporeMat = () => shader('spore', `${V}attribute vec4 aTint; void main() { vec3 p = position; p.x += sin(uTime * 0.21 + aTint.a) * 1.6 + uTime * 0.25; p.z += cos(uTime * 0.17 + aTint.a * 1.7) * 1.6;
  p.xz = mod(p.xz - uPose.xz + 28.0, 56.0) - 28.0; float edge = 1.0 - smoothstep(18.0, 27.0, length(p.xz)); p.xz += uPose.xz; p.y = uFoot + 0.2 + p.y * 7.0 + sin(uTime * 0.4 + aTint.a * 3.0) * 0.5;
  vColor = aTint.rgb; vA = edge * step(18.5, length(p.xz)) * (0.45 + 0.4 * sin(uTime * 1.3 + aTint.a * 9.0)); vec4 mv = modelViewMatrix * vec4(p, 1.0); float size = 0.09; ${SIZE} gl_Position = projectionMatrix * mv; }`, DOT, true);
/** Embers climbing out of the trench. */
export const emberMat = () => shader('ember', `${V}attribute vec4 aTint; void main() { float t = fract(uTime * aTint.g + aTint.a); vec3 p = position; p.y += t * (4.0 + aTint.r * 9.0); p.x += sin(t * 7.0 + aTint.a * 40.0) * (0.3 + t); p.z += t * 2.5;
  vColor = mix(vec3(1.0, 0.62, 0.2), vec3(1.0, 0.16, 0.04), t); vA = smoothstep(0.0, 0.06, t) * (1.0 - t) * 1.5; vec4 mv = modelViewMatrix * vec4(p, 1.0); float size = 0.13 * (1.2 - t); ${SIZE} gl_Position = projectionMatrix * mv; }`, DOT, true);
const CARD = 'attribute vec3 aAt; attribute vec4 aKind; varying vec2 vUv; varying float vSeed;\n';
const PUFF = 'varying vec2 vUv; varying float vSeed; varying vec3 vColor; varying float vA; uniform float uTime;\n';
/** Low mist: wide cards turned to the camera about the vertical, faded when close so they never fill the screen. */
export const mistMat = () => shader('mist', `${V}${CARD}void main() { vUv = uv; vSeed = aKind.y; vec3 at = aAt; at.x += sin(uTime * 0.05 + aKind.y) * 3.0; vec2 to = cameraPosition.xz - at.xz; float d = length(to); vec2 s = vec2(to.y, -to.x) / max(d, 0.01);
  vA = 0.34 * smoothstep(7.0, 22.0, d) * (1.0 - smoothstep(90.0, 150.0, d)); vColor = mix(vec3(0.20, 0.13, 0.30), vec3(0.10, 0.20, 0.32), fract(aKind.y * 3.7));
  vec3 p = at + vec3(s.x, 0.0, s.y) * position.x * aKind.x + vec3(0.0, position.y * aKind.x * 0.24 + 0.9, 0.0); gl_Position = vA < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  `${PUFF}void main() { vec2 q = vUv * 2.0 - 1.0; float m = max(0.0, 1.0 - dot(q, q)); float n = 0.62 + 0.38 * sin(q.x * 5.0 + vSeed * 9.0 + sin(q.y * 4.0 + uTime * 0.12) * 1.5); gl_FragColor = vec4(vColor, m * m * n * vA);\n${END}\n}`, false);
/** Smoke rising from the hottest parts of the trench, lit orange from below while it is young. */
export const smokeMat = () => shader('smoke', `${V}${CARD}void main() { vUv = uv; vSeed = aKind.y; float t = fract(uTime * 0.035 + aKind.y); vec3 at = aAt + vec3(t * t * 7.0 + sin(t * 5.0 + aKind.z) * 0.9, 0.5 + t * aKind.w, t * 4.0); float k = aKind.x * (0.35 + 1.5 * t);
  vec4 mv = viewMatrix * vec4(at, 1.0); vA = smoothstep(0.0, 0.14, t) * (1.0 - t) * 0.5 * smoothstep(3.0, 11.0, -mv.z); vColor = mix(vec3(0.55, 0.17, 0.06), vec3(0.055, 0.042, 0.07), smoothstep(0.0, 0.3, t));
  float a = aKind.z + t * 1.2, c = cos(a), n = sin(a); mv.xy += mat2(c, n, -n, c) * position.xy * k; gl_Position = vA < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv; }`,
  `${PUFF}void main() { vec2 q = vUv * 2.0 - 1.0; float d = length(q); float a = atan(q.y, q.x); float m = smoothstep(1.0, 0.15, d + 0.13 * sin(a * 3.0 + vSeed * 30.0) + 0.07 * sin(a * 7.0 - vSeed * 11.0)); gl_FragColor = vec4(vColor, m * vA);\n${END}\n}`, false);
