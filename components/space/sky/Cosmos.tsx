'use client';
// The sky over the crash site: dusk, the Milky Way, a ringed giant with its moon, a black hole, aurora and meteors. 8 draw calls at most.
// Shaders use directions only, so nothing here has to follow the camera. Everything is drawn after the opaque world and before other
// transparent things (renderOrder below -10), so ground and ship hide the sky before its pixels cost anything.
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { AURORA, BAKE_GIANT, BAKE_LENS, BAKE_NEBULA, BAKE_VERT, DOME, GIANT, HOLE, METEOR, MOON, STAR, STAR_VERT, VERT } from './shaders';
import { BAND, GIANT_AT, HOLE_AT, HORIZON, MOON_AT, R, SHEPHERD, SUN, facing, grainPixels, random, reach, ringPixels, starField, sunIn, tiltOf, toward } from './places';

/** <fog attach="fog" args={fogArgs} />. The colour equals the dome at the horizon, so far cliffs melt into the dusk. */
export const fogArgs: [string, number, number] = [HORIZON, 40, 290];
/** Unit vector from the ground towards the sun, which sits low on the left (-x) when facing the ship from START. */
export const sunDirection: [number, number, number] = SUN;

function data(px: Uint8Array<ArrayBuffer>, w: number, h: number, wrap: THREE.Wrapping, mips: boolean) {
  const t = new THREE.DataTexture(px, w, h, THREE.RGBAFormat); t.wrapS = t.wrapT = wrap; t.magFilter = THREE.LinearFilter;
  t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = mips; t.needsUpdate = true; return t;
}
const target = (w: number, h: number, type: THREE.TextureDataType = THREE.UnsignedByteType) => new THREE.WebGLRenderTarget(w, h, { type, depthBuffer: false, wrapS: THREE.RepeatWrapping });

/** Turns the star map so the bright heart of the Milky Way stands left of the ship and its band climbs over it. */
function skyTurn() {
  const map = (u: number, v: number) => { const a = (u - 0.5) * Math.PI * 2, b = (v - 0.5) * Math.PI; return new THREE.Vector3(-Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)); }; // the map shows the sky from inside, so x runs the other way
  const frame = (a: THREE.Vector3, b: THREE.Vector3) => { const z = a.clone().cross(b).normalize(); return new THREE.Matrix4().makeBasis(a, z.clone().cross(a), z); };
  const here = frame(new THREE.Vector3(...toward(-32, 24)), new THREE.Vector3(...toward(12, 58))), there = frame(map(0.757, 0.36), map(0.625, 0.81));
  return new THREE.Matrix3().setFromMatrix4(there.multiply(here.transpose()));
}
/** Real imagery replaces the painted sky and giant as soon as it has arrived; if it never does, the painted ones stay. */
function loadReal(mats: { dome: THREE.ShaderMaterial; giant: THREE.ShaderMaterial }) {
  const got: THREE.Texture[] = []; let on = true;
  const load = (file: string, use: (t: THREE.Texture) => void, mips: boolean) => new THREE.TextureLoader().load(file, (t) => {
    if (!on) return t.dispose();
    t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = mips; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; got.push(t); use(t);
  }, undefined, () => {});
  load('/space/real/jupiter.webp', (t) => { mats.giant.uniforms.map.value = t; mats.giant.uniforms.real.value = 1; }, false);
  load('/space/real/starmap.webp', (t) => { mats.dome.uniforms.stars.value = t; mats.dome.uniforms.sky.value = 1; }, false);
  return () => { on = false; got.forEach((t) => t.dispose()); };
}

function build() {
  const time = { value: 40 }, dpr = { value: 1 }, sun = new THREE.Vector3(...SUN);
  const grain = data(grainPixels(), 256, 256, THREE.RepeatWrapping, false), ring = data(ringPixels(), 1024, 1, THREE.ClampToEdgeWrapping, true);
  const nebula = target(2048, 768), clouds = target(1536, 768), lens = target(768, 476, THREE.HalfFloatType);
  const holeSize = new THREE.Vector2(...HOLE_AT.size), giantSize = new THREE.Vector2(...GIANT_AT.size);
  const giantM = facing(GIANT_AT), holeM = facing(HOLE_AT), moonM = facing(MOON_AT);
  const sky = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, vertexShader = VERT) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, premultipliedAlpha: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide });
  const mats = {
    dome: sky(DOME, { map: { value: nebula.texture }, sun: { value: sun }, horizon: { value: new THREE.Color().setStyle(HORIZON, THREE.LinearSRGBColorSpace) }, stars: { value: null }, turn: { value: skyTurn() }, sky: { value: 0 } }),
    stars: sky(STAR, { time, dpr }, STAR_VERT),
    aurora: sky(AURORA, { grain: { value: grain }, time }),
    giant: sky(GIANT, { map: { value: clouds.texture }, ring: { value: ring }, sun: { value: sunIn(giantM) }, size: { value: giantSize }, tilt: { value: tiltOf(GIANT_AT.tilt) }, time, real: { value: 0 } }),
    hole: sky(HOLE, { lens: { value: lens.texture }, grain: { value: grain }, size: { value: holeSize }, time }),
    moon: sky(MOON, { grain: { value: grain }, sun: { value: sunIn(moonM) }, tint: { value: new THREE.Vector3(1, 0.86, 0.78) }, seed: { value: 0.2 } }),
    shepherd: sky(MOON, { grain: { value: grain }, sun: { value: sunIn(giantM) }, tint: { value: new THREE.Vector3(0.82, 0.93, 1) }, seed: { value: 0.63 } }),
    meteor: sky(METEOR, { power: { value: 0 } }),
  };
  mats.dome.side = THREE.BackSide; mats.dome.blending = THREE.NoBlending;
  const field = starField(), stars = new THREE.BufferGeometry();
  stars.setAttribute('position', new THREE.BufferAttribute(field.pos, 3)); stars.setAttribute('tint', new THREE.BufferAttribute(field.tint, 3)); stars.setAttribute('star', new THREE.BufferAttribute(field.star, 3));
  const A = R * 0.75;
  const geos = {
    dome: new THREE.SphereGeometry(R, 48, 32), stars, quad: new THREE.PlaneGeometry(2, 2),
    aurora: new THREE.CylinderGeometry(A, A, A * 0.8, 48, 1, true, (165 * Math.PI) / 180, Math.PI / 2).translate(0, A * 0.5, 0), // azimuth -75 to 15 degrees
  };
  const g = reach(GIANT_AT.unit), h = reach(HOLE_AT.unit), m = reach(MOON_AT.unit) * 1.04;
  const giantAt = giantM.clone().scale(new THREE.Vector3(g * giantSize.x, g * giantSize.y, 1)), holeAt = holeM.clone().scale(new THREE.Vector3(h * holeSize.x, h * holeSize.y, 1)), moonAt = moonM.clone().scale(new THREE.Vector3(m, m, 1));

  /** Paint the three start-up textures on the GPU. */
  const bake = (gl: THREE.WebGLRenderer) => {
    const scene = new THREE.Scene(), cam = new THREE.Camera(), quad = new THREE.Mesh(geos.quad); quad.frustumCulled = false; scene.add(quad);
    const before = gl.getRenderTarget();
    const paint = (fragmentShader: string, to: THREE.WebGLRenderTarget, uniforms: Record<string, THREE.IUniform>) => {
      const mat = new THREE.ShaderMaterial({ vertexShader: BAKE_VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false });
      quad.material = mat; gl.setRenderTarget(to); gl.render(scene, cam); mat.dispose();
    };
    paint(BAKE_NEBULA, nebula, { band: { value: new THREE.Vector3(...BAND) } });
    paint(BAKE_GIANT, clouds, {});
    paint(BAKE_LENS, lens, { size: { value: holeSize }, tilt: { value: tiltOf(HOLE_AT.tilt) } });
    gl.setRenderTarget(before);
  };
  const dispose = () => { for (const x of [...Object.values(mats), ...Object.values(geos), grain, ring, nebula, clouds, lens]) x.dispose(); };
  return { time, dpr, mats, geos, giantM, giantAt, holeAt, moonAt, bake, dispose };
}

const ORDER = { dome: -30, stars: -29, aurora: -28, behind: -27, giant: -26, front: -25 } as const;
const LAP = (Math.PI * 2) / SHEPHERD.period, TILT = (GIANT_AT.tilt * Math.PI) / 180, SHOOT = 0.95; // seconds a meteor lasts

export default function Cosmos() {
  const gl = useThree((s) => s.gl);
  const sky = useMemo(build, []);
  const shepherd = useRef<THREE.Mesh>(null), meteor = useRef<THREE.Mesh>(null), still = useRef(false);
  const own = useMemo(() => ({ rnd: random(909), t: 0, next: 5, from: new THREE.Vector3(), to: new THREE.Vector3(), x: new THREE.Vector3(), y: new THREE.Vector3(), z: new THREE.Vector3(), size: new THREE.Vector3(), m: new THREE.Matrix4() }), []);
  useEffect(() => {
    const canvas = gl.domElement, again = () => sky.bake(gl);
    again(); const drop = loadReal(sky.mats); canvas.addEventListener('webglcontextrestored', again);
    return () => { canvas.removeEventListener('webglcontextrestored', again); drop(); sky.dispose(); };
  }, [gl, sky]);
  useEffect(() => { const q = window.matchMedia('(prefers-reduced-motion: reduce)'), set = () => { still.current = q.matches; }; set(); q.addEventListener('change', set); return () => q.removeEventListener('change', set); }, []);

  useFrame((state, delta) => {
    const dt = still.current ? 0 : Math.min(delta, 0.1), { time, dpr, mats, giantM } = sky;
    time.value += dt; dpr.value = state.viewport.dpr;

    const moon = shepherd.current;
    if (moon) { // round the giant, passing behind it and then in front
      const a = SHEPHERD.start + (time.value - 40) * LAP, g = reach(GIANT_AT.unit) * SHEPHERD.orbit, c = Math.cos(a) * g, s = Math.sin(a) * g, r = reach(SHEPHERD.unit) * 1.04;
      own.x.set(c, -s * Math.sin(TILT), 0).applyMatrix4(giantM);
      moon.matrix.copy(giantM).setPosition(own.x).scale(own.y.set(r, r, 1)); moon.matrixWorldNeedsUpdate = true;
      moon.renderOrder = s > 0 ? ORDER.front : ORDER.behind;
    }

    const streak = meteor.current;
    if (!streak) return;
    own.t += dt;
    if (still.current || own.t < own.next) { streak.visible = false; return; }
    const k = (own.t - own.next) / SHOOT, { rnd, from, to, x, y, z, m } = own;
    if (k >= 1) { own.t = 0; own.next = 5 + rnd() * 9; streak.visible = false; from.set(0, 0, 0); return; }
    if (from.lengthSq() === 0) { // a new one: mostly over the ship, always falling
      const az = -70 + rnd() * 130, el = 34 + rnd() * 24, side = rnd() < 0.5 ? -1 : 1;
      from.fromArray(toward(az, el)); to.fromArray(toward(az + side * (14 + rnd() * 16), el - 12 - rnd() * 10));
    }
    z.copy(from).lerp(to, k).normalize(); x.copy(to).sub(from).addScaledVector(z, -z.dot(x)).normalize(); z.negate(); y.crossVectors(z, x);
    const len = R * 0.085 * Math.sin(Math.PI * Math.min(1, k * 1.2 + 0.1));
    m.makeBasis(x, y, z).setPosition(z.x * -R, z.y * -R, z.z * -R).scale(own.size.set(Math.max(len, 1), R * 0.0026, 1));
    streak.matrix.copy(m); streak.matrixWorldNeedsUpdate = true; streak.visible = true; mats.meteor.uniforms.power.value = Math.sin(Math.PI * k) * 1.1;
  });

  const { mats, geos } = sky, at = { frustumCulled: false, matrixAutoUpdate: false } as const;
  return (
    <>
      <hemisphereLight args={['#93a8ff', '#5a3442', 2.1]} />
      <directionalLight color="#ffae74" intensity={2.6} position={[SUN[0] * 100, SUN[1] * 100, SUN[2] * 100]} />
      <mesh {...at} geometry={geos.dome} material={mats.dome} renderOrder={ORDER.dome} />
      <points {...at} geometry={geos.stars} material={mats.stars} renderOrder={ORDER.stars} />
      <mesh {...at} geometry={geos.aurora} material={mats.aurora} renderOrder={ORDER.aurora} />
      <mesh {...at} geometry={geos.quad} material={mats.hole} matrix={sky.holeAt} renderOrder={ORDER.behind} />
      <mesh {...at} geometry={geos.quad} material={mats.moon} matrix={sky.moonAt} renderOrder={ORDER.behind} />
      <mesh {...at} geometry={geos.quad} material={mats.giant} matrix={sky.giantAt} renderOrder={ORDER.giant} />
      <mesh {...at} ref={shepherd} geometry={geos.quad} material={mats.shepherd} />
      <mesh {...at} ref={meteor} geometry={geos.quad} material={mats.meteor} visible={false} renderOrder={ORDER.front} />
    </>
  );
}
