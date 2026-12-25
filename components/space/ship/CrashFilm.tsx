'use client';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { C } from '../shared/materials';
import { cue } from '../store';
import { EYE, START, terrain } from '../world';
import { buildFlying, clock, drop, flySkin, heat, lit, paint, merge, place, sailMat } from './parts';
import { calm, dots, free, puffs } from './fx';

// Shots end at these seconds: glide, pulled off course, entry, skid, waking.
const CUT = [4.4, 7.8, 10.8, 13.9, 16.6] as const;
const HITS: [at: number, strength: number][] = [[5.3, 0.35], [6.6, 0.5], [8.6, 0.4], [11.65, 0.9], [12.5, 0.6], [13.55, 1]];
const SPACE_Y = 620, WAKE_PITCH = 0.06; // the pitch Player starts with
const clamp = (t: number) => Math.max(0, Math.min(1, t)), smooth = (t: number) => { const k = clamp(t); return k * k * (3 - 2 * k); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const scarX = (z: number) => -Math.sin(z * 0.03) * 3; // middle of the trench in world.ts
const SKID = { z0: -118, z1: -43, secs: CUT[3] - CUT[2] };
const skidZ = (t: number) => mix(SKID.z0, SKID.z1, 1 - (1 - clamp(t / SKID.secs)) ** 2);

/** Private sky for the space shots: stars, the ringed giant and the moon we fall on, traced analytically (no loops). */
function makeSky() {
  const uniforms = { uP: { value: new THREE.Vector3() }, uM: { value: new THREE.Vector3() }, uL: { value: new THREE.Vector3(0.788, 0.282, 0.547) }, uAir: { value: 0 }, uT: { value: 0 } };
  const material = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide,
    vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 vD; uniform vec3 uP, uM, uL; uniform float uAir, uT;
      float h(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float ball(vec3 d, vec3 c) { float b = dot(d, c), k = b * b - dot(c, c) + 1.; return k > 0. && b > 0. ? b - sqrt(k) : -1.; }
      void main() { vec3 d = normalize(vD), q = d * 70., c = floor(q); float s = h(c);
        vec3 col = vec3(.006, .007, .018) + vec3(.05, .025, .08) * pow(max(0., 1. - abs(d.y * .8 + d.x * .5 + sin(d.z * 5.) * .06) * 2.4), 2.);
        col += step(.965, s) * smoothstep(.3, 0., length(fract(q) - .5)) * (.3 + fract(s * 91.) * 1.3) * mix(vec3(1., .8, .6), vec3(.65, .8, 1.), fract(s * 531.));
        float t = ball(d, uP);
        if (t > 0.) { vec3 n = d * t - uP; float l = max(0., dot(n, uL)), y = n.y * .95 + n.x * .3, b = sin(y * 21. + sin(y * 7. + n.z * 2.) * 1.3) * .5 + .5, e = sin(y * 53. + n.z * 3.) * .5 + .5;
          col = mix(mix(vec3(.72, .42, .28), vec3(.95, .8, .58), b), vec3(.42, .25, .42), e * .3) * (l * 1.15 + .012) + vec3(.5, .35, .7) * pow(1. - max(0., -dot(n, d)), 4.) * l * .8; }
        vec3 N = vec3(.29, .92, .26); float w = dot(uP, N) / dot(d, N); vec3 r = d * w - uP; float R = length(r);
        if (w > 0. && (t < 0. || w < t) && R > 1.3 && R < 2.35) { float a = (.55 + .45 * sin(R * 46.) * sin(R * 17.)) * smoothstep(1.3, 1.4, R) * smoothstep(2.35, 2.2, R) * (1. - smoothstep(.03, .0, abs(R - 1.92)) * .9), g = dot(r, uL);
          float dark = g < 0. && R * R - g * g < 1. ? .04 : 1.; col = mix(col, vec3(.86, .7, .56) * dark, a * .8); }
        float m = ball(d, uM);
        if (m > 0.) { vec3 n = d * m - uM; float l = max(0., dot(n, uL)), k = sin(n.x * 9. + sin(n.y * 13.) * 1.4) * sin(n.z * 11. + n.y * 7.) * .5 + .5; col = mix(vec3(.3, .13, .12), vec3(.62, .33, .24), k) * (l + .02) + vec3(.55, .4, .8) * pow(1. - max(0., -dot(n, d)), 3.) * (l * 1.4 + .05); }
        if (uAir > 0.) { float v = d.y * .5 + .5, f = sin(d.x * 40. + sin(d.y * 11.) * 2.) * sin(d.y * 31. + uT * 26.) * .5 + .5; col = mix(col, mix(vec3(.62, .22, .1), vec3(.1, .05, .17), smoothstep(.15, .7, v)) * (.75 + f * .3), uAir); }
        gl_FragColor = vec4(col, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  return { geometry: new THREE.SphereGeometry(160, 24, 16), material, uniforms };
}
/** Shock-heated gas: the air in front is compressed and glows, then streams back past the ship. */
function makePlasma() {
  const uniforms = { uK: { value: 0 }, uT: { value: 0 } };
  const material = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vP, vN, vV; void main() { vP = position; vec4 m = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -m.xyz; gl_Position = projectionMatrix * m; }',
    fragmentShader: `varying vec3 vP, vN, vV; uniform float uK, uT; void main() { float z = vP.z, a = atan(vP.y, vP.x);
      float e = 1. - abs(dot(normalize(vN), normalize(vV))), s = sin(a * 17. + sin(z * .3 + uT * 9.)) * sin(z * .55 + uT * 34. + a * 5.) * .5 + .5, f = smoothstep(-1., .9, z / 24.), front = smoothstep(4., 21., z);
      vec3 c = mix(vec3(1., .28, .08), vec3(1., .78, .55), front) + vec3(.35, .1, .5) * e * (1. - f);
      gl_FragColor = vec4(c * uK * (f * f * (.12 + s * .55) * (.35 + e) + front * front * .5), 1.);
      #include <colorspace_fragment>
    }`,
  });
  const g = new THREE.SphereGeometry(1, 40, 28).rotateX(Math.PI / 2); const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i), w = z < 0 ? 1 + z * 0.25 : 1; p.setXYZ(i, p.getX(i) * 17 * w, p.getY(i) * 9.5 * w + 4.5 - Math.min(0, z) * 5, z < 0 ? z * 44 : z * 21); }
  g.computeVertexNormals();
  return { geometry: g, material, uniforms };
}
/** Full-screen black with an eye-shaped opening. open 0 = shut, 1 = gone. */
function makeLids() {
  const uniforms = { uOpen: { value: 0 }, uFade: { value: 1 } };
  const material = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vQ; void main() { vQ = position.xy; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'varying vec2 vQ; uniform float uOpen, uFade; void main() { float lid = uOpen * 2.6 * (1. - vQ.x * vQ.x * .32), a = uOpen > .995 ? 0. : smoothstep(lid - .34 * uOpen - .02, lid + .02, abs(vQ.y)); gl_FragColor = vec4(0., 0., 0., max(a, uFade)); }',
  });
  return { geometry: new THREE.PlaneGeometry(2, 2), material, uniforms };
}

function Film({ onDone }: { onDone: () => void }) {
  const done = useRef(onDone); done.current = onDone;
  const s = useRef({ t: 0, hit: 0, over: false, shake: 0 });
  const rig = useRef<THREE.Group>(null), sky = useRef<THREE.Mesh>(null), plasma = useRef<THREE.Mesh>(null), plume = useRef<THREE.Mesh>(null), dust = useRef<THREE.Mesh>(null), sparks = useRef<THREE.Points>(null);
  const kit = useMemo(() => {
    const u = { uT: { value: 0 }, uH: { value: 400 }, uZ: { value: 0 } };
    const jet = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
    const plumeGeo = merge([1, -1].flatMap((k) => [[1.3, 15, 0.22], [0.8, 9, 0.5]].map(([r, l, gain]) => paint(place(new THREE.ConeGeometry(r, l, 16, 1, true), 8.75 * k, 5.35, -17 - l / 2, -Math.PI / 2), C.plasma, { gain }))));
    // dust is born where the hull was `age` seconds ago and then billows; same deceleration curve as skidZ
    const T = SKID.secs.toFixed(3), span = (SKID.z1 - SKID.z0).toFixed(1);
    const bornAt = (v: string) => `(${SKID.z0.toFixed(1)} + ${span} * (1. - pow(1. - clamp(${v} / ${T}, 0., 1.), 2.)))`;
    return {
      u, ship: buildFlying(), sky: makeSky(), plasma: makePlasma(), lids: makeLids(), plume: { geometry: plumeGeo, material: jet },
      dust: puffs(64, [[0, 0, 0]], { uT: u.uT }, `
        float life = 1.5, c = uT / life + seed.x, age = fract(c) * life, b = uT - age; float sd = seed.y < .5 ? -1. : 1.;
        float z = ${bornAt('b')}; p = vec3(-sin(z * .03) * 3. + sd * (7. + seed.z * 5. + age * 7.), -1. + age * (5. + seed.w * 9.) - age * age * 1.6, z + 9. - seed.z * 14. + age * 5.);
        size = 3. + age * 9.; alpha = step(.75, b) * smoothstep(0., .12, age) * (1. - age / life) * .5; tint = mix(vec3(.5, .2, .1), vec3(.3, .16, .14), age);`),
      sparks: dots(Array.from({ length: 150 }, (): [number, number, number] => [0, 0, 0]), ['#ffb25a', '#ff7a2c', '#fff0c8'], { uT: u.uT, uH: u.uH }, `
        float life = .55 + seed.y * .5, c = uT / life + seed.x, age = fract(c) * life, b = uT - age, sd = seed.z < .5 ? -1. : 1.;
        float z = ${bornAt('b')}; p = vec3(-sin(z * .03) * 3. + sd * (5. + seed.w * 5.) + sd * age * 9., -1.6 + age * (5. + seed.w * 11.) - age * age * 6., z + 11. + age * (16. - seed.y * 22.)); size = .3; bright = step(.75, b) * (1. - age / life) * 2.4;`),
    };
  }, []);
  useEffect(() => () => { heat.value = 0; drop(kit.ship); [kit.sky, kit.plasma, kit.lids, kit.plume, kit.dust, kit.sparks].forEach(free); }, [kit]);
  const V = useMemo(() => ({ look: new THREE.Vector3(), p: new THREE.Vector3() }), []);

  useFrame(({ camera, gl }, raw) => {
    const m = s.current, g = rig.current; if (!g || m.over) return;
    const dt = Math.min(raw, 0.1), t = (m.t += dt), shot = CUT.findIndex((c) => t < c), u = kit.sky.uniforms, lids = kit.lids.uniforms;
    while (m.hit < HITS.length && t >= HITS[m.hit][0]) { cue('impact', HITS[m.hit][1]); m.shake = Math.max(m.shake, HITS[m.hit][1]); m.hit++; }
    m.shake *= Math.exp(-2.2 * dt);
    if (shot < 0) { // finished: leave the camera exactly where the player takes over
      m.over = true; camera.position.set(START.x, terrain(START.x, START.z) + EYE, START.z); camera.rotation.set(WAKE_PITCH, START.yaw, 0, 'YXZ'); done.current(); return;
    }
    const from = shot ? CUT[shot - 1] : 0, k = (t - from) / (CUT[shot] - from), space = shot < 3;
    kit.u.uH.value = gl.domElement.height / 2; clock.value = t + 5;
    g.visible = shot < 4;
    if (sky.current) sky.current.visible = space;
    if (plasma.current) plasma.current.visible = shot === 2;
    if (plume.current) plume.current.visible = shot < 2;
    if (dust.current) dust.current.visible = shot === 3; if (sparks.current) sparks.current.visible = shot === 3;
    const fadeIn = shot === 0 ? 1 - smooth(t / 1.1) : shot < 4 ? 1 - smooth((t - from) / 0.22) : 0, fadeOut = shot < 3 ? smooth((t - CUT[shot] + 0.2) / 0.2) : shot === 3 ? smooth((t - 13.55) / 0.12) : 0;
    lids.uFade.value = Math.max(fadeIn, fadeOut); lids.uOpen.value = 1;
    let jolt = m.shake * 0.8; const look = V.look, wave = (a: number, b: number) => Math.sin(t * a) * Math.sin(t * b + 1);
    camera.up.set(0, 1, 0);

    if (shot === 0) { // a calm passage: the giant fills the sky behind her
      g.position.set(0, SPACE_Y, mix(-14, 10, k)); g.rotation.set(0, 0, Math.sin(t * 0.5) * 0.03, 'YXZ');
      camera.position.set(mix(44, 33, smooth(k)), SPACE_Y + mix(3, 9, k), mix(30, 24, k)); look.set(-4, SPACE_Y + 8, mix(-4, 2, k));
      u.uL.value.set(0.788, 0.282, 0.547); u.uP.value.set(-1.9, 0.35 + k * 0.05, -1.15 + k * 0.12); u.uM.value.set(-9, 3.4, -16); u.uAir.value = 0; heat.value = 0;
    } else if (shot === 1) { // something takes hold of her: she rolls away towards the moon ahead
      const pull = smooth(k), kick = t > 5.3 ? Math.exp(-(t - 5.3) * 1.6) : 0;
      g.position.set(pull * 7 + kick * wave(31, 17), SPACE_Y - pull * 11, mix(0, 24, k * k)); g.rotation.set(pull * 0.42, pull * 0.32, -pull * 0.75 + kick * wave(23, 11) * 0.3, 'YXZ');
      camera.position.set(-15, SPACE_Y + 17, -46 + k * 9); look.set(3 + pull * 3, SPACE_Y + 2 - pull * 7, 14);
      u.uL.value.set(0.503, 0.503, -0.704); u.uP.value.set(1.75, 0.5, 2.15); const near = mix(5.2, 1.9, k * k); u.uM.value.set(-0.02 * near, -0.36 * near, 0.93 * near); u.uAir.value = 0; heat.value = pull * 0.15; jolt += k * 0.12;
    } else if (shot === 2) { // entry
      const burn = smooth(k * 1.8); g.position.set(wave(19, 7) * 0.5, SPACE_Y + wave(23, 9) * 0.5, 0); g.rotation.set(0.3 + wave(7, 3) * 0.03, 0, -0.12 + wave(5, 3) * 0.12, 'YXZ');
      camera.position.set(mix(-31, -25, k), SPACE_Y - mix(7, 3, k), mix(39, 32, k)); look.set(0, SPACE_Y + 2, 2);
      u.uP.value.set(4, 3, -5); u.uM.value.set(0, -30, 0); u.uAir.value = smooth(k * 1.6) * 0.9; u.uT.value = t; heat.value = burn; kit.plasma.uniforms.uK.value = burn * (0.85 + wave(41, 13) * 0.15); kit.plasma.uniforms.uT.value = t; jolt += 0.2 + burn * 0.3;
    } else if (shot === 3) { // down the trench towards us
      const a = t - from, z = skidZ(a), x = scarX(z), air = Math.max(0, 1 - a / 0.85), ground = air > 0 ? 0 : 1; kit.u.uT.value = a;
      g.position.set(x, terrain(x, z) + 0.9 + air * air * 9 + air * 13 + ground * Math.abs(wave(17, 9)) * 0.5, z); g.rotation.set(air > 0 ? -0.06 : 0.07 + wave(13, 7) * 0.02, wave(3, 2) * 0.05 * ground, (air > 0 ? 0.1 * air : -0.07) + wave(15, 8) * 0.025 * ground, 'YXZ');
      const cx = 15, cz = -23; camera.position.set(cx, Math.max(terrain(cx, cz), 0) + 1.9, cz); look.set(x * 0.6 + 2, g.position.y + 4, z + 4); heat.value = 0.55 * (1 - k); jolt += ground * smooth((z + 110) / 60) * 0.35;
    } else { // eyes open beside the wreck
      const a = t - from, open = smooth((a - 0.45) / 0.5) * 0.32 * (1 - smooth((a - 1.0) / 0.22)) + smooth((a - 1.3) / 0.95), rise = smooth((a - 0.5) / 2); heat.value = 0;
      lids.uOpen.value = clamp(open); camera.position.set(START.x, terrain(START.x, START.z) + mix(0.45, EYE, rise), START.z); camera.rotation.set(mix(0.5, WAKE_PITCH, rise), START.yaw + mix(0.12, 0, rise), mix(0.42, 0, rise), 'YXZ'); return;
    }
    camera.position.x += wave(47, 29) * jolt * 0.5; camera.position.y += wave(53, 31) * jolt * 0.5; camera.lookAt(look); camera.rotateZ(wave(37, 23) * jolt * 0.03);
    if (sky.current) sky.current.position.copy(camera.position);
  });

  return (
    <group>
      <mesh ref={sky} geometry={kit.sky.geometry} material={kit.sky.material} frustumCulled={false} />
      <group ref={rig}>
        <mesh geometry={kit.ship.skin} material={flySkin()} frustumCulled={false} />
        <mesh geometry={kit.ship.sails} material={sailMat()} frustumCulled={false} />
        <mesh geometry={kit.ship.lights} material={lit()} frustumCulled={false} />
        <mesh ref={plume} geometry={kit.plume.geometry} material={kit.plume.material} frustumCulled={false} />
        <mesh ref={plasma} geometry={kit.plasma.geometry} material={kit.plasma.material} frustumCulled={false} renderOrder={2} />
      </group>
      <mesh ref={dust} {...kit.dust} frustumCulled={false} renderOrder={3} />
      <points ref={sparks} {...kit.sparks} frustumCulled={false} renderOrder={4} />
      <mesh geometry={kit.lids.geometry} material={kit.lids.material} frustumCulled={false} renderOrder={9999} />
    </group>
  );
}

/** The arrival, about 16 seconds. Drives the camera while mounted. With reduced motion it hands over at once. */
export default function CrashFilm({ onDone }: { onDone: () => void }) {
  const still = calm(), done = useRef(onDone); done.current = onDone;
  useEffect(() => { if (still) done.current(); }, [still]);
  return still ? null : <Film onDone={onDone} />;
}
