'use client';
import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { gold, flat } from './materials';

/** A gilt-framed picture. Pass the longest width/height you have room for; the image keeps its own proportions. Front faces +z, origin at its centre. */
export default function Picture({ src, aspect, maxW = 2.4, maxH = 2.4, frame = 0.14, ...rest }: {
  src: string; aspect: number; // width / height
  maxW?: number; maxH?: number; frame?: number; position?: [number, number, number]; rotation?: [number, number, number];
}) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let live = true; let made: THREE.Texture | null = null;
    new THREE.TextureLoader().load(src, (t) => { made = t; if (!live) return t.dispose(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; setTex(t); });
    return () => { live = false; made?.dispose(); };
  }, [src]);
  const w = Math.min(maxW, maxH * aspect), h = w / aspect;
  const border = useMemo(() => { // four bars merged into one draw call
    const bars = ([[0, h / 2 + frame / 2, w + frame * 2, frame], [0, -h / 2 - frame / 2, w + frame * 2, frame], [w / 2 + frame / 2, 0, frame, h], [-w / 2 - frame / 2, 0, frame, h]] as const)
      .map(([x, y, fw, fh]) => new THREE.BoxGeometry(fw, fh, 0.12).translate(x, y, 0.05));
    const g = mergeGeometries(bars); bars.forEach((x) => x.dispose()); return g;
  }, [w, h, frame]);
  useEffect(() => () => border.dispose(), [border]);
  return (
    <group {...rest}>
      <mesh geometry={border} material={gold()} />
      <mesh position={[0, 0, 0.02]} material={tex ? undefined : flat('#6b5640')}>
        <planeGeometry args={[w, h]} />
        {tex && <meshStandardMaterial map={tex} roughness={0.7} />}
      </mesh>
    </group>
  );
}
