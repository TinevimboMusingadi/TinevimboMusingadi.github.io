'use client';
import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { glow, flat } from './materials';

/** A photo on a lit screen. Give the most width/height available; proportions are kept. Front faces +z, origin at its centre. */
export default function Photo({ src, aspect, maxW = 2.4, maxH = 2, color = '#58e1ff', ...rest }: {
  src: string; aspect: number; maxW?: number; maxH?: number; color?: string; position?: [number, number, number]; rotation?: [number, number, number];
}) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let live = true, made: THREE.Texture | null = null;
    new THREE.TextureLoader().load(src, (t) => { made = t; if (!live) return t.dispose(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; setTex(t); });
    return () => { live = false; made?.dispose(); };
  }, [src]);
  const w = Math.min(maxW, maxH * aspect), h = w / aspect;
  return (
    <group {...rest}>
      <mesh position={[0, 0, -0.04]} material={flat('#141a2c', 0.4, 0.5)}><boxGeometry args={[w + 0.16, h + 0.16, 0.06]} /></mesh>
      <mesh position={[0, -h / 2 - 0.05, 0]} material={glow(color)}><boxGeometry args={[w, 0.025, 0.02]} /></mesh>
      <mesh>{tex ? <><planeGeometry args={[w, h]} /><meshBasicMaterial map={tex} toneMapped={false} fog={false} /></> : <planeGeometry args={[w, h]} />}</mesh>
    </group>
  );
}
