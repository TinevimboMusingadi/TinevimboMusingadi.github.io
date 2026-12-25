'use client';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import Label from '../shared/Label';
import { facet, glass, once } from '../shared/materials';
import { breachAt, buildWreck, clock, drop, lean, lit, metal, sailMat, wreckSkin } from './parts';
import { calm, dots, free, puffs } from './fx';

const uH = { value: 400 };
/** Fire inside the torn hull. */
const fireMat = () => once('nyFire', () => new THREE.ShaderMaterial({
  uniforms: { uT: clock }, side: THREE.DoubleSide,
  vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float uT; varying vec2 vU; void main() { vec2 q = vU - .5;
    float n = sin(q.x * 19. + sin(q.y * 13. + uT * .9) * 1.6) * sin(q.y * 17. - uT * 1.3) * .5 + .5, f = .8 + .2 * sin(uT * 9.) * sin(uT * 5.3), k = smoothstep(.55, .05, length(q));
    gl_FragColor = vec4(mix(vec3(.03, .012, .01), vec3(1.5, .5, .13), k * (.25 + n * .75) * f) + vec3(.8, .5, .2) * pow(n * k, 5.), 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
}));
/** Pools of light on the ground by the hatch and under the breach. */
const poolMat = () => once('nyPool', () => new THREE.ShaderMaterial({
  uniforms: { uT: clock }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  vertexShader: 'varying vec2 vU; varying float vX; void main() { vU = uv; vX = position.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float uT; varying vec2 vU; varying float vX; void main() { float k = smoothstep(1., 0., length(vU - .5) * 2.), f = vX > 5. ? .75 + .25 * sin(uT * 9.) * sin(uT * 5.3) : 1.;
    gl_FragColor = vec4(vec3(1., .42, .14) * k * k * .42 * f, 1.);
    #include <colorspace_fragment>
  }`,
}));

export default function Wreck() {
  const parts = useMemo(buildWreck, []);
  const pools = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), im = [[0, 25.5, 9, 11], [15, 19, 13, 11]] as const;
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    im.forEach(([x, z, w, d], i) => { const p = g.getAttribute('position'), t = g.getAttribute('uv'); for (let k = 0; k < 4; k++) { pos.push(x + p.getX(k) * w, 0.04, z + p.getZ(k) * d); uv.push(t.getX(k), t.getY(k)); } idx.push(...Array.from(g.index!.array, (n) => n + i * 4)); });
    g.dispose(); const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); o.setIndex(idx); return o;
  }, []);
  const smoke = useMemo(() => puffs(34, [[breachAt.x, breachAt.y, breachAt.z], [breachAt.x - 0.8, breachAt.y + 0.4, breachAt.z - 1], [8.9, 5.3, -14.6]], { uT: clock }, `
    float k = fract(uT * (.045 + seed.y * .03) + seed.x);
    p += vec3((seed.z - .5) * 1.4 - k * k * 7. - sin(k * 5. + seed.w * 6.) * .7, k * 15., (seed.w - .5) * 1.4 - k * 5.);
    size = 1.5 + k * 7.; alpha = smoothstep(0., .12, k) * (1. - k) * (1. - k) * .42; tint = mix(vec3(.75, .24, .09), vec3(.13, .11, .16), smoothstep(0., .2, k));`), []);
  const sparks = useMemo(() => dots(Array.from({ length: 70 }, (_, i): [number, number, number] => (i % 3 === 2 ? [8.9, 4.9, -14.5] : [breachAt.x + Math.sin(i * 4) * 1.3, breachAt.y + Math.cos(i * 3) * 0.7 - 0.3, breachAt.z + Math.cos(i * 5) * 1.3])), ['#ffb25a', '#ff8436', '#ffe2ae'], { uT: clock, uH }, `
    float g = floor(seed.x * 4.), c = uT * .42 + g * .29, t = fract(c) * 2.4 - seed.y * .25, on = step(.35, fract(sin(floor(c) * 12.7 + g * 5.1) * 437.5));
    vec3 v = vec3(1.4 + (seed.y - .5) * 5., 1.5 + seed.z * 3.6, (seed.w - .4) * 5.); if (position.z < -10.) v.z = -abs(v.z) - 1.;
    p += v * max(t, 0.) + vec3(0., -1.95 * t * t, 0.); size = .16 * (1. - t * .35); bright = on * step(0., t) * smoothstep(1.7, .5, t) * 2.2;`), []);
  const lamps = useMemo(() => {
    const p: [number, number, number][] = [], c: string[] = [], add = (x: number, y: number, z: number, k: string) => { p.push([x, y + lean(x, z), z]); c.push(k); };
    add(-12, 25.1, -19, '#ff5a46'); add(-6.6, 3.1, 15.3, '#7dffb0'); add(-0.2, 13, 3.7, '#ff5a46'); add(3.8, 16.5, -4.6, '#ffb25a');
    for (let i = 0; i < 6; i++) add(-(12.6 - Math.abs(i - 2) * 0.35), 6.35 - i * 0.12, -9 + i * 3.4, '#58e1ff');
    for (let i = 0; i < 4; i++) add(11.6 - i * 0.3, 5.8 - i * 0.35, -8 + i * 3.6, '#ff7a3c');
    p.push([-3.2, 5.3, 17.35], [3.2, 5.3, 17.35], [-1.85, 0.15, 23], [1.85, 0.15, 23]); c.push('#ffd0a0', '#ffd0a0', '#58e1ff', '#58e1ff');
    return dots(p, c, { uT: clock, uH }, 'float h = fract(sin(floor(uT * (6. + seed.y * 9.)) * 91.7 + seed.x * 57.) * 437.5); size = .9; bright = (.35 + .65 * smoothstep(-.2, .7, sin(uT * (1.2 + seed.z) + seed.x * 6.3))) * step(.14 + seed.w * .22, h) * .8;');
  }, []);
  useEffect(() => () => { drop(parts); pools.dispose(); free(smoke); free(sparks); free(lamps); }, [parts, pools, smoke, sparks, lamps]);
  const still = useRef(false);
  useEffect(() => { still.current = calm(); clock.value = 40.3; }, []);
  useFrame(({ gl }, dt) => { uH.value = gl.domElement.height / 2; if (!still.current) clock.value = (clock.value + Math.min(dt, 0.1)) % 3600; });
  const ink = '#ffe9cf';
  return (
    <group>
      <mesh geometry={parts.skin} material={wreckSkin()} />
      <mesh geometry={parts.sails} material={sailMat()} />
      <mesh geometry={parts.dark} material={metal()} />
      <mesh geometry={parts.glow} material={lit()} />
      <mesh geometry={parts.dirt} material={once('nyDirt', () => { const m = (facet('#ffffff', 0.95) as THREE.MeshStandardMaterial).clone(); m.vertexColors = true; m.side = THREE.DoubleSide; return m; })} />
      <mesh geometry={parts.fire} material={fireMat()} />
      <mesh geometry={pools} material={poolMat()} />
      <mesh geometry={parts.canopy} material={glass('#ffcf9a', 0.2)} />
      <mesh {...smoke} frustumCulled={false} renderOrder={3} />
      <points {...sparks} frustumCulled={false} renderOrder={4} />
      <points {...lamps} frustumCulled={false} renderOrder={4} />
      <Label width={5.6} height={0.95} position={[0, 5.33, 17.24]} background="#141a2c" ink={ink} lines={[{ text: 'NYENYEDZI', size: 6.4, font: 'display', gap: 0 }]} />
      <Label width={9} height={1.35} position={[-14.52, 4.6, -1]} rotation={[0, -Math.PI / 2 + 0.01, 0]} background={null} ink="#ff9a5c" res={114} lines={[{ text: 'NYENYEDZI', size: 7.5, font: 'display', gap: 0 }]} />
      <Label width={9} height={1.35} position={[14.52, 2.9, -1]} rotation={[0, Math.PI / 2, 0]} background={null} ink="#ff9a5c" res={114} lines={[{ text: 'NYENYEDZI', size: 7.5, font: 'display', gap: 0 }]} />
    </group>
  );
}
