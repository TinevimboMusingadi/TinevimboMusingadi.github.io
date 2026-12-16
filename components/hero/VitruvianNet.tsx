'use client';
import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

const N = 5200;

function rand(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

// Shape A: a Vitruvian-style figure (circle, square, body in two poses).
function vitruvian(r: () => number) {
  const segs: [number, number, number, number][] = [
    // torso + head neck
    [0, 0.62, 0, -0.1],
    // arms horizontal and raised
    [0, 0.48, -0.92, 0.48], [0, 0.48, 0.92, 0.48],
    [0, 0.48, -0.82, 0.86], [0, 0.48, 0.82, 0.86],
    // legs straight and spread
    [0, -0.1, -0.16, -1.0], [0, -0.1, 0.16, -1.0],
    [0, -0.1, -0.6, -0.86], [0, -0.1, 0.6, -0.86],
  ];
  const pts: number[] = [];
  for (let i = 0; i < N; i++) {
    const k = r();
    let x = 0, y = 0;
    if (k < 0.26) {
      const a = r() * Math.PI * 2; const rr = 1.12 + (r() - 0.5) * 0.012;
      x = Math.cos(a) * rr; y = Math.sin(a) * rr - 0.06;
    } else if (k < 0.48) {
      const s = 0.98; const t = r() * 4; const side = Math.floor(t); const f = t - side;
      const yb = -1.0, yt = -1.0 + 2 * s;
      if (side === 0) { x = -s + 2 * s * f; y = yb; } else if (side === 1) { x = s; y = yb + (yt - yb) * f; }
      else if (side === 2) { x = s - 2 * s * f; y = yt; } else { x = -s; y = yt - (yt - yb) * f; }
    } else if (k < 0.56) {
      const a = r() * Math.PI * 2; x = Math.cos(a) * 0.13; y = 0.74 + Math.sin(a) * 0.15;
    } else if (k < 0.62) {
      // faint construction rays
      const a = r() * Math.PI * 2; const t = r() * 1.12; x = Math.cos(a) * t; y = Math.sin(a) * t - 0.06;
    } else {
      const s = segs[Math.floor(r() * segs.length)]; const t = r();
      x = s[0] + (s[2] - s[0]) * t + (r() - 0.5) * 0.02; y = s[1] + (s[3] - s[1]) * t + (r() - 0.5) * 0.02;
    }
    pts.push(x, y, (r() - 0.5) * 0.08);
  }
  return pts;
}

// Shape B: a neural network (layers of nodes plus edges).
function network(r: () => number) {
  const layers = [4, 7, 9, 7, 3];
  const nodes: [number, number][] = [];
  const layerIdx: number[][] = [];
  layers.forEach((n, li) => {
    const idx: number[] = [];
    for (let j = 0; j < n; j++) {
      idx.push(nodes.length);
      nodes.push([-1.1 + (2.2 * li) / (layers.length - 1), ((j - (n - 1) / 2) / 4) * 0.95 - 0.04]);
    }
    layerIdx.push(idx);
  });
  const edges: [number, number][] = [];
  // sparse wiring: each node connects to its 3 nearest neighbours in the next layer, so the lines read clearly
  for (let l = 0; l < layers.length - 1; l++)
    for (const a of layerIdx[l]) {
      const near = [...layerIdx[l + 1]].sort((p, q) => Math.abs(nodes[p][1] - nodes[a][1]) - Math.abs(nodes[q][1] - nodes[a][1])).slice(0, 3);
      for (const b of near) edges.push([a, b]);
    }
  const pts: number[] = [];
  for (let i = 0; i < N; i++) {
    let x = 0, y = 0;
    if (r() < 0.34) {
      const nd = nodes[Math.floor(r() * nodes.length)]; const a = r() * Math.PI * 2; const rr = 0.055 + r() * 0.008;
      x = nd[0] + Math.cos(a) * rr; y = nd[1] + Math.sin(a) * rr;
    } else {
      const e = edges[Math.floor(r() * edges.length)]; const t = r();
      x = nodes[e[0]][0] + (nodes[e[1]][0] - nodes[e[0]][0]) * t; y = nodes[e[0]][1] + (nodes[e[1]][1] - nodes[e[0]][1]) * t;
    }
    pts.push(x, y, (r() - 0.5) * 0.08);
  }
  return pts;
}

const vertex = /* glsl */ `
  uniform float uProgress; uniform float uTime; uniform vec2 uMouse; uniform float uPixel;
  attribute vec3 posB; attribute float seed;
  varying float vSeed; varying float vGlow;
  void main() {
    float p = smoothstep(0.0, 1.0, clamp(uProgress * 1.4 - seed * 0.4, 0.0, 1.0));
    vec3 pos = mix(position, posB, p);
    // drift: particles wander in mid-flight like ink in water
    float mid = sin(p * 3.14159);
    pos.x += sin(uTime * 0.7 + seed * 40.0) * 0.05 * mid;
    pos.y += cos(uTime * 0.6 + seed * 31.0) * 0.05 * mid;
    pos.xy += vec2(sin(uTime*0.4+seed*9.0), cos(uTime*0.35+seed*7.0)) * 0.004;
    // cursor repel
    vec2 d = pos.xy - uMouse; float dist = length(d);
    float push = smoothstep(0.35, 0.0, dist);
    pos.xy += normalize(d + 0.0001) * push * 0.16;
    vGlow = push; vSeed = seed;
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (1.6 + seed * 2.0 + push * 2.5) * uPixel;
  }
`;
const fragment = /* glsl */ `
  varying float vSeed; varying float vGlow;
  void main() {
    vec2 c = gl_PointCoord - 0.5; float d = length(c);
    float a = smoothstep(0.5, 0.15, d);
    vec3 ink = vec3(0.231, 0.165, 0.102);
    vec3 chalk = vec3(0.71, 0.263, 0.165);
    vec3 col = mix(ink, chalk, step(0.9, vSeed) + vGlow * 0.8);
    gl_FragColor = vec4(col, a * (0.55 + vSeed * 0.4));
  }
`;

function FitCamera() {
  const { camera, size } = useThree();
  useFrame(() => {
    const z = Math.min(size.width, size.height) / 2.55;
    if (Math.abs((camera as THREE.OrthographicCamera).zoom - z) > 0.5) {
      (camera as THREE.OrthographicCamera).zoom = z;
      camera.updateProjectionMatrix();
    }
  });
  return null;
}

function Particles() {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const { viewport, gl } = useThree();
  const mouse = useRef(new THREE.Vector2(9, 9));
  const moved = useRef(false);
  useEffect(() => {
    const on = () => { moved.current = true; };
    window.addEventListener('pointermove', on, { once: true });
    return () => window.removeEventListener('pointermove', on);
  }, []);

  const geometry = useMemo(() => {
    const r = rand(42);
    const a = vitruvian(r);
    const b = network(r);
    const seeds = new Float32Array(N);
    for (let i = 0; i < N; i++) seeds[i] = r();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3));
    g.setAttribute('posB', new THREE.Float32BufferAttribute(b, 3));
    g.setAttribute('seed', new THREE.BufferAttribute(seeds, 1));
    return g;
  }, []);

  const uniforms = useMemo(
    () => ({ uProgress: { value: 0 }, uTime: { value: 0 }, uMouse: { value: new THREE.Vector2(9, 9) }, uPixel: { value: Math.min(gl.getPixelRatio(), 2) } }),
    [gl],
  );

  useFrame((state) => {
    if (!mat.current) return;
    const t = state.clock.elapsedTime;
    mat.current.uniforms.uTime.value = t;
    // hold the figure, morph to the network, hold, morph back (about 14 s per cycle)
    const cyc = (t % 14) / 14;
    const target = cyc < 0.3 ? 0 : cyc < 0.5 ? (cyc - 0.3) / 0.2 : cyc < 0.8 ? 1 : 1 - (cyc - 0.8) / 0.2;
    mat.current.uniforms.uProgress.value = target;
    // keep the cursor far away until the visitor actually moves it (pointer defaults to the centre)
    const px = moved.current ? (state.pointer.x * viewport.width) / 2 : 9;
    const py = moved.current ? (state.pointer.y * viewport.height) / 2 : 9;
    mouse.current.lerp(new THREE.Vector2(px, py), 0.12);
    mat.current.uniforms.uMouse.value.copy(mouse.current);
  });

  return (
    <points geometry={geometry}>
      <shaderMaterial ref={mat} vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} transparent depthWrite={false} />
    </points>
  );
}

export default function VitruvianNet() {
  return (
    <Canvas
      orthographic
      camera={{ zoom: 190, position: [0, 0, 5] }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      style={{ background: 'transparent' }}
      aria-hidden
    >
      <FitCamera />
      <Particles />
    </Canvas>
  );
}
