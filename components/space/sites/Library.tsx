'use client';
// The Archive: the crown of a buried vault. A shaft of stored light goes down, a helix rises, and each channel I learn from is a crystal shard.
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { channels, readingDesk, shelves, type Channel } from '@/content/library';
import type { Obstacle } from '../world';
import { getState } from '../store';
import Exhibit from '../shared/Exhibit';
import Label from '../shared/Label';
import { Hit, Kit, Stars, crystalMaterial, lightMaterial, matter, mix, seeded, starMaterial, useClock, useKit, useKits, useOwn, useReduced, useVisitor, type V3 } from './kit-b';

const WELL_Z = -1, WELL_R = 2.1, ARC_R = 6.6; // the shaft, and the circle the shards stand on
const DESK: V3 = [5.6, 0, 6.6], DESK_YAW = -0.75;
const order: Channel['shelf'][] = ['frontier', 'wonder', 'builders'];
const ARC = [-1.3, 0, 1.3]; // middle of each shelf, turned from straight ahead (-z)
const spot = (a: number, r = ARC_R): V3 => [Math.sin(a) * r, 0, WELL_Z - Math.cos(a) * r];
const shards = order.flatMap((s, f) => { const list = channels.filter((c) => c.shelf === s); return list.map((c, i) => ({ c, f, a: ARC[f] + (i - (list.length - 1) / 2) * 0.292, id: `library/${c.handle.slice(1).toLowerCase()}` })); });
/** The channel's own hue from content, lifted so it glows at dusk. */
const shine = (hex: string) => { const h = { h: 0, s: 0, l: 0 }; new THREE.Color(hex).getHSL(h, THREE.SRGBColorSpace); return new THREE.Color().setHSL(h.h, Math.max(0.72, h.s), 0.58, THREE.SRGBColorSpace); };
const RIBS = [-2.45, -1.96, -1.47, -0.98, -0.49, 0, 0.49, 0.98, 1.47, 1.96]; // none at the front right, where the console stands

export const obstacles: Obstacle[] = [
  [0, WELL_Z, WELL_R + 0.35], ...RIBS.map((a): Obstacle => { const p = spot(a, 10.3); return [p[0], p[2], 0.75]; }),
  ...[-0.85, 0.85].map((x): Obstacle => [DESK[0] + x * Math.cos(DESK_YAW), DESK[2] - x * Math.sin(DESK_YAW), 0.7]),
];

function drawVault(): { body: Kit; light: Kit } {
  const body = new Kit(), light = new Kit(), rnd = seeded(23);
  // ribs of the buried dome: tapered, curving inwards, some broken short
  RIBS.forEach((a, i) => {
    const p = spot(a, 10.3), reach = [0.62, 1, 0.8, 1, 0.92, 1, 1, 0.7, 1, 0.86, 0.5][i], N = 12;
    const arc = (t: number): [number, number, number] => { const u = t * 1.12; return [Math.sin(u) * 8.2, (1 - Math.cos(u)) * 8, u]; }; // height, how far inward, lean
    const rings: V3[][] = [], strip: V3[] = [];
    for (let j = 0; j <= N; j++) {
      const t = (j / N) * reach, [y, inn, u] = arc(t), w = 0.44 * (1 - 0.55 * t), d = 0.5 * (1 - 0.5 * t) * (j % 4 === 2 ? 1.18 : 1), cy = Math.cos(u), sy = Math.sin(u);
      const q = (x: number, z: number): V3 => [x, y - 0.35 - z * sy, inn + z * cy]; // z runs from the outer face to the inner face
      rings.push([q(-w * 0.6, d), q(w * 0.6, d), q(w, 0), q(w * 0.5, -d), q(-w * 0.5, -d), q(-w, 0)]);
      if (j && j < N) strip.push(q(0, d + 0.03));
    }
    const turn: V3 = [0, -a, 0];
    body.at(p, turn, () => { body.loft(rings, (_, y) => mix('#54404c', '#3c4a78', y / 7)); body.box(1.25, 0.3, 1.3, '#463541', [0, 0.05, 0.1], [0.1, 0.2 * (i % 3 - 1), 0]); });
    light.at(p, turn, () => {
      light.tube(strip, 0.03, '#7aa2ff', 20, 4);
      for (let k = 0; k < 7; k++) { const [y, inn, u] = arc((0.14 + k * 0.105) * reach); for (const x of [-0.17, 0.17]) if (rnd() < 0.8) light.at([x, y - 0.35 - 0.4 * Math.sin(u), inn + 0.4 * Math.cos(u) + 0.05], [-u, 0, 0], () => light.box(0.09, 0.05 + rnd() * 0.24, 0.03, rnd() < 0.3 ? '#b98cff' : '#3f6fe0')); }
    });
  });
  // the broken crown ring they once met at
  for (let i = 0; i < 9; i++) { if (i === 2 || i === 6) continue; const a = (i / 9) * Math.PI * 2, p = spot(a, 5.2); body.at([p[0], 7.3 + 0.14 * Math.sin(i * 2.2), p[2]], [0.06 * (i % 3 - 1), -a, 0.05 * (i % 2)], () => body.box(3.2, 0.3, 0.42, '#34406c')); light.at([p[0], 7.1 + 0.14 * Math.sin(i * 2.2), p[2]], [0, -a, 0], () => light.box(2.7, 0.03, 0.1, '#58a0ff')); }
  // paving that slips under the sand
  for (let i = 0; i < 30; i++) { const a = rnd() * 6.28, r = 3 + rnd() * 6.4; if (Math.cos(a) < -0.5) continue; const p = spot(a, r); body.box(0.7 + rnd() * 0.8, 0.06, 0.6 + rnd() * 0.5, i % 3 ? '#43364a' : '#38395c', [p[0], 0.005 + rnd() * 0.015, p[2]], [0, -a, 0]); }
  // lip of the shaft: segmented iris, half open
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, p = spot(a, WELL_R + 0.18); body.at(p, [0, -a, 0], () => { body.box(1.08, 0.42, 0.34, i % 2 ? '#4a5590' : '#3b4478', [0, 0.17, 0]); body.box(0.5, 0.05, 0.7, '#59659c', [0.1, 0.4, 0.2], [0, 0.35, 0]); }); light.at(p, [0, -a, 0], () => light.box(0.6, 0.05, 0.02, '#8fc0ff', [0, 0.2, 0.18])); }
  light.torus(WELL_R - 0.02, 0.03, '#8fc0ff', [0, 0.12, WELL_Z], [Math.PI / 2, 0, 0], 48, 4);
  // an emitter under every shard, and a rail of light for each shelf
  for (const s of shards) { const p = spot(s.a), c = shine(s.c.spine).multiplyScalar(0.8), hex = `#${c.getHexString()}`; body.cyl(0.3, 0.42, 0.08, '#3b4478', [p[0], 0.05, p[2]], undefined, 8); light.torus(0.26, 0.025, hex, [p[0], 0.11, p[2]], [Math.PI / 2, 0, 0], 16, 4); light.cyl(0.3, 0.12, 1.1, (_, y) => mix(hex, '#000000', 0.72 + (y / 1.1 + 0.5) * 0.28), [p[0], 0.66, p[2]], undefined, 8, true); }
  ARC.forEach((a) => { const pts: V3[] = []; for (let i = 0; i <= 10; i++) { const p = spot(a + (i / 10 - 0.5) * 1.15, ARC_R + 0.75); pts.push([p[0], 0.06, p[2]]); } light.tube(pts, 0.025, '#4f7ae0', 16, 4); });
  // reading console: a wing on one leg with three raised screens
  body.at(DESK, [0, DESK_YAW, 0], () => { body.slab([[-1.75, -0.3], [1.75, -0.3], [1.95, 0.2], [1.2, 0.42], [-1.2, 0.42], [-1.95, 0.2]], 0.1, '#48548c', [0, 0.92, 0], [Math.PI / 2 - 0.12, 0, 0]); body.cyl(0.24, 0.5, 0.9, '#343c68', [0, 0.45, -0.05], undefined, 6); for (const x of SCREENS) body.box(x ? 0.98 : 1.18, 0.62, 0.05, '#222a4c', [x, 1.32, -0.09], [-0.32, 0, 0]); });
  light.at(DESK, [0, DESK_YAW, 0], () => { light.box(3.2, 0.025, 0.02, '#7aa2ff', [0, 0.95, 0.36]); for (const x of SCREENS) light.box(0.7, 0.02, 0.02, '#58e1ff', [x, 0.99, 0.05]); light.torus(0.5, 0.02, '#4f7ae0', [0, 0.05, -0.05], [Math.PI / 2, 0, 0], 24, 4); });
  return { body, light };
}
const SCREENS = [-1.18, 0, 1.18];

/* ── The helix: two strands, with the bits written on the rungs between them ── */
const TALL = 27, TURNS = 4.5, HR = 1.05;
function drawHelix(k: Kit) {
  const fade = (c: string) => (_: number, y: number) => mix(c, '#000000', 0.1 + 0.9 * (y / TALL) ** 1.6);
  const strand = (off: number): V3[] => Array.from({ length: 73 }, (_, i): V3 => { const t = i / 72, a = off + t * TURNS * Math.PI * 2, r = HR * (1 - 0.35 * t); return [Math.cos(a) * r, 0.2 + t * TALL, Math.sin(a) * r]; });
  k.tube(strand(0), 0.055, fade('#7aa2ff'), 144, 4); k.tube(strand(Math.PI), 0.055, fade('#b98cff'), 144, 4);
  const rnd = seeded(61);
  for (let i = 1; i < 66; i++) {
    const t = i / 66, a = t * TURNS * Math.PI * 2, r = HR * (1 - 0.35 * t), c = `#${mix(i % 2 ? '#58e1ff' : '#7aa2ff', '#000000', 0.25 + 0.75 * t ** 1.4).getHexString()}`;
    k.at([0, 0.2 + t * TALL, 0], [0, -a, 0], () => { let x = -r; while (x < r - 0.12) { const w = 0.1 + rnd() * 0.28; if (rnd() < 0.62) k.box(Math.min(w, r - x), 0.028, 0.028, c, [x + w / 2, 0, 0]); x += w + 0.06; } });
  }
}
/** Sixteen invented signs, drawn as strokes on a small grid. */
function glyphTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d')!, rnd = seeded(314); c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#fff'; c.lineWidth = 5; c.lineCap = 'round';
  for (let i = 0; i < 16; i++) { const ox = (i % 4) * 64 + 16, oy = Math.floor(i / 4) * 64 + 16, at = () => [ox + Math.floor(rnd() * 3) * 16, oy + Math.floor(rnd() * 3) * 16] as const; let p = at(); c.beginPath(); c.moveTo(...p); for (let j = 0; j < 4; j++) { const q = at(); c.lineTo(q[0], p[1]); c.lineTo(...q); p = q; } c.stroke(); c.beginPath(); c.arc(...at(), 4, 0, 7); c.stroke(); }
  return new THREE.CanvasTexture(cv);
}
const RISE = 18;
function drawGlyphs() {
  const s = new Stars(), rnd = seeded(97);
  for (let i = 0; i < 170; i++) { const a = rnd() * 6.283, near = rnd() < 0.6, r = near ? 1.3 + rnd() * 1.3 : 3 + rnd() * 5.5; s.add([Math.cos(a) * r, rnd() * RISE, Math.sin(a) * r], mix('#58e1ff', '#b98cff', rnd()).multiplyScalar(near ? 0.85 : 0.45), 0.13 + rnd() * 0.12, [0.35, 0, 0.35, rnd() * 6.283]); }
  return s.build();
}
/** Looking down the shaft: for each pixel, where the eye's ray meets the cylinder wall below the disc. One step, no loop. */
const shaftMaterial = () => new THREE.ShaderMaterial({
  uniforms: { uT: { value: 0 }, uR: { value: WELL_R } },
  vertexShader: 'varying vec3 vP, vEye; void main() { vP = position; vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float uT, uR; varying vec3 vP, vEye;
    void main() { vec3 d = normalize(vP - vEye); float a = max(dot(d.xz, d.xz), 1e-5), b = dot(vP.xz, d.xz), c = min(dot(vP.xz, vP.xz) - uR * uR, 0.0);
    float t = (-b + sqrt(b * b - a * c)) / a, deep = -d.y * t, floorT = 16.0; vec3 col = vec3(0.01, 0.014, 0.04);
    if (deep < floorT) { vec3 q = vP + d * t; vec2 cell = vec2((atan(q.z, q.x) / 6.28318 + 0.5) * 36.0, deep * 2.6), id = floor(cell), f = fract(cell); float h = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453);
      float box = step(0.18, f.x) * step(f.x, 0.82) * step(0.3, f.y) * step(f.y, 0.72), on = step(0.55, h) * (0.55 + 0.45 * sin(uT * (0.6 + h * 1.8) + h * 40.0));
      col += mix(vec3(0.1, 0.25, 0.9), vec3(0.5, 0.25, 0.9), fract(h * 7.0)) * box * on * 1.5 * exp(-deep * 0.13) + vec3(0.12, 0.3, 0.8) * (1.0 - smoothstep(0.0, 0.06, abs(fract(deep * 0.325) - 0.5) - 0.02)) * 0.5 * exp(-deep * 0.16); }
    else { vec2 q = (vP + d * (floorT / max(-d.y, 1e-3))).xz / uR; col += vec3(0.25, 0.5, 1.0) * (1.0 - dot(q, q)) * 0.8; }
    gl_FragColor = vec4(col, 1.0);\n#include <colorspace_fragment>\n}`,
});

/** A long crystal with an off-centre point at each end. */
function drawShard(k: Kit) {
  const ring = (r: number, y: number, ox = 0): V3[] => Array.from({ length: 6 }, (_, j): V3 => { const a = (j * Math.PI) / 3 + 0.2; return [Math.sin(a) * r + ox, y, Math.cos(a) * r * 0.72]; });
  k.loft([ring(0.01, -0.8, 0.05), ring(0.25, -0.42), ring(0.33, 0.2), ring(0.24, 0.5, -0.03), ring(0.01, 0.86, -0.08)], '#ffffff');
  for (const [x, y, s, lean] of [[0.3, -0.42, 0.36, -0.5], [-0.27, -0.5, 0.3, 0.55]]) k.at([x, y, 0.05], [0, 0, lean], () => k.loft([ring(0.01, -0.8), ring(0.25, -0.3), ring(0.3, 0.3), ring(0.01, 0.8)], '#ffffff'), s);
}
function Shards() {
  const ref = useRef<THREE.InstancedMesh>(null), geo = useKit(drawShard), still = useReduced(), visitor = useVisitor(ref);
  const own = useOwn(() => ({ mat: crystalMaterial({ data: 0.9 }) })); useClock([own.mat]);
  const live = useMemo(() => ({ out: shards.map(() => 0), turn: shards.map((_, i) => i * 1.3), color: shards.map((s) => shine(s.c.spine)), o: new THREE.Object3D(), c: new THREE.Color(), set: false }), []);
  const lay = (t: number) => {
    const m = ref.current; if (!m) return; const { o, c } = live;
    shards.forEach((s, i) => { const k = live.out[i], e = k * k * (3 - 2 * k), p = spot(s.a); o.position.set(p[0], 2.15 + 0.42 * e + Math.sin(t * 0.9 + i * 1.7) * 0.05, p[2]); o.rotation.set(0, live.turn[i], 0.06 * (1 - e)); o.scale.setScalar(1 + 0.16 * e); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.copy(live.color[i]).multiplyScalar(0.8 + 0.75 * e)); });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { lay(0); if (ref.current) ref.current.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2, WELL_Z), ARC_R + 1.5); }, []);
  useFrame(({ clock }, raw) => {
    const v = visitor(); if (live.set && Math.hypot(v.x, v.z) > 45) return; // too far to notice
    const id = getState().focus?.id, dt = Math.min(raw, 0.05); live.set = true;
    shards.forEach((s, i) => { const goal = s.id === id ? 1 : 0; live.out[i] = still ? goal : THREE.MathUtils.clamp(live.out[i] + (goal ? dt : -dt) * 1.8, 0, 1); if (!still) live.turn[i] += dt * (0.08 + 1.5 * live.out[i]); });
    lay(still ? 0 : clock.elapsedTime);
  });
  return <instancedMesh ref={ref} args={[geo, own.mat, shards.length]} />;
}

export default function Library() {
  const g = useKits(drawVault), helix = useKit(drawHelix), spin = useRef<THREE.Mesh>(null), still = useReduced();
  const own = useOwn(() => {
    const map = glyphTexture(), disc = new THREE.CircleGeometry(WELL_R, 48).rotateX(-Math.PI / 2);
    return { map, disc, glyphGeo: drawGlyphs(), glyph: starMaterial({ rise: RISE, speed: 0.022, glyphs: map }), light: lightMaterial({ base: 1.05, flow: 0.1 }), beam: lightMaterial({ base: 1.2, flow: 0.3 }), shaft: shaftMaterial() };
  });
  useClock([own.glyph, own.light, own.beam, own.shaft]);
  useFrame(({ clock }) => { if (spin.current && !still) spin.current.rotation.y = clock.elapsedTime * 0.16; });
  return (
    <group>
      <mesh geometry={g.body} material={matter(true, 0.24)} />
      <mesh geometry={g.light} material={own.light} />
      <mesh geometry={own.disc} material={own.shaft} position={[0, 0.1, WELL_Z]} />
      <mesh ref={spin} geometry={helix} material={own.beam} position={[0, 0, WELL_Z]} />
      <points geometry={own.glyphGeo} material={own.glyph} position={[0, 0.2, WELL_Z]} />
      <Shards />

      {order.map((s, f) => { const p = spot(ARC[f], ARC_R + 0.7); return <Label key={s} width={3.2} height={0.42} position={[p[0], 3.55, p[2]]} rotation={[0, -ARC[f], 0]} background={null} ink="#cfe0ff" lines={[{ text: shelves[s].title, size: 6, font: 'display', gap: 0 }]} />; })}
      {shards.map(({ c, a, id }) => (
        <Exhibit key={id} id={id} label={`Open ${c.name}`} position={spot(a)} rotation={[0, -a, 0]} anchor={[0, 1.5, 0.5]} radius={2.2} panel={{
          title: c.name, kicker: `${shelves[c.shelf].title} · YouTube channel`,
          body: `${c.why} I keep it on the shelf called ${shelves[c.shelf].title}: ${shelves[c.shelf].note.charAt(0).toLowerCase()}${shelves[c.shelf].note.slice(1)}. The channel belongs to its own makers; this is only a pointer to their work.`,
          href: c.url, hrefLabel: `Watch ${c.handle} on YouTube`,
        }}>
          <Hit size={[1, 2.2, 0.8]} position={[0, 2, 0]} />
          <Label width={1.55} height={0.5} position={[0, 1.02, 0.42]} background="#0a1230" res={300} lines={[{ text: c.name, size: 2.7, font: 'display', gap: 0.6 }, { text: c.handle, size: 1.9, font: 'mono', color: '#8fb4ff', gap: 0 }]} />
        </Exhibit>
      ))}

      <group position={DESK} rotation={[0, DESK_YAW, 0]}>
        {readingDesk.map((d, i) => (
          <Exhibit key={d.href} id={`library/desk-${i + 1}`} label={`Read: ${d.title}`} position={[SCREENS[i], 1.32, -0.09]} anchor={[0, 0.1, 0.5]} radius={1.9} panel={{ title: d.title, kicker: 'On the reading console', body: `By ${d.by}. ${d.note}`, href: d.href, hrefLabel: 'Open the source' }}>
            <group rotation={[-0.32, 0, 0]}><Label width={SCREENS[i] ? 0.92 : 1.12} height={0.56} position={[0, 0, 0.03]} res={420} background="#0b1634" lines={[{ text: d.title, size: 1.35, font: 'display', gap: 0.9 }, { text: d.by, size: 0.9, color: '#8fb4ff', gap: 0 }]} /></group>
          </Exhibit>
        ))}
      </group>
    </group>
  );
}
