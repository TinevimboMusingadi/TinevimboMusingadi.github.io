'use client';
// Small GPU-animated effects: soft smoke, sparks and blinking lamps. All motion is a function of time in the vertex shader.
import * as THREE from 'three';

const rnd = (seed: number) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
export interface Uniforms { [k: string]: THREE.IUniform }

/** Camera-facing puffs. `body` sets `vec3 p` (world position), `size`, `alpha`, `tint` from `seed` (vec4), `origin` and uniform uT. */
export function puffs(count: number, origins: [number, number, number][], uniforms: Uniforms, body: string, additive = false) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), r = rnd(77);
  g.index = q.index; g.setAttribute('position', q.getAttribute('position')); g.instanceCount = count;
  const seed = new Float32Array(count * 4), org = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) { for (let j = 0; j < 4; j++) seed[i * 4 + j] = r(); org.set(origins[i % origins.length], i * 3); }
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4)); g.setAttribute('origin', new THREE.InstancedBufferAttribute(org, 3));
  const m = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: `attribute vec4 seed; attribute vec3 origin; ${Object.keys(uniforms).map((k) => `uniform float ${k};`).join('')} varying vec2 vQ; varying vec4 vC; varying float vS;
      void main() { vec3 p = origin; float size = 1., alpha = 1.; vec3 tint = vec3(1.); ${body}
        float a = seed.w * 6.28 + uT * (seed.x - .5) * .3; vQ = position.xy * 2.; vS = seed.z * 9.; vC = vec4(tint, alpha);
        vec4 mv = viewMatrix * vec4(p, 1.); mv.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy * size; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec2 vQ; varying vec4 vC; varying float vS;
      void main() { float d = length(vQ), n = sin(vQ.x * 4. + vS) * sin(vQ.y * 5. - vS) * .22 + sin(vQ.x * 9. - vQ.y * 7. + vS) * .08;
        float a = smoothstep(1., .15, d + n * (.4 + d)) * vC.a * smoothstep(1., .85, d); if (a < .004) discard; gl_FragColor = vec4(vC.rgb * (1. + n * .7), a); ${END} }`,
  });
  return { geometry: g, material: m };
}

/** Glowing points. `body` sets `p`, `size` (metres) and `bright`; colours come from `colors`. */
export function dots(points: [number, number, number][], colors: string[], uniforms: Uniforms, body: string) {
  const g = new THREE.BufferGeometry(), r = rnd(313), n = points.length, seed = new Float32Array(n * 4), c = new Float32Array(n * 3), k = new THREE.Color();
  for (let i = 0; i < n; i++) { for (let j = 0; j < 4; j++) seed[i * 4 + j] = r(); k.set(colors[i % colors.length]).toArray(c, i * 3); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 4)); g.setAttribute('tint', new THREE.BufferAttribute(c, 3));
  const m = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 seed; attribute vec3 tint; ${Object.keys(uniforms).map((u) => `uniform float ${u};`).join('')} varying vec3 vC;
      void main() { vec3 p = position; float size = .3, bright = 1.; ${body}
        vC = tint * bright; vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(size * projectionMatrix[1][1] * uH / max(.1, -mv.z), 1.5, 90.); }`,
    fragmentShader: `varying vec3 vC; void main() { float d = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., 0., d); gl_FragColor = vec4(vC * (a * a + smoothstep(.35, .1, d)), 1.); ${END} }`,
  });
  return { geometry: g, material: m };
}
export const free = (f: { geometry: THREE.BufferGeometry; material: THREE.Material }) => { f.geometry.dispose(); f.material.dispose(); };
export const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
