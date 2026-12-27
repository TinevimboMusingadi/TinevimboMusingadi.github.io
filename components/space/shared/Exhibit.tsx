'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import { getState, setState, usables, type Panel } from '../store';

/** Wrap an object to make it usable: walking up to it shows a prompt; E, tap or click opens its reading panel (or runs onUse). */
export default function Exhibit({ id, label, panel, onUse, radius = 3, anchor = [0, 1.4, 0], children, ...group }: {
  id: string; // unique across the building, e.g. "research/kwtfs"
  label: string; // short prompt, e.g. "Read about steering"
  panel?: Panel; onUse?: () => void;
  radius?: number; // how close the visitor must be, in metres
  anchor?: [number, number, number]; // local point the distance is measured from
  position?: [number, number, number]; rotation?: [number, number, number]; scale?: number;
  children: ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  const act = useRef(() => {});
  act.current = () => (onUse ? onUse() : panel && setState({ panel }));
  useEffect(() => {
    const g = ref.current; if (!g) return;
    g.updateWorldMatrix(true, false);
    const p = g.localToWorld(new THREE.Vector3(...anchor));
    usables.set(id, { id, label, x: p.x, y: p.y, z: p.z, radius, activate: () => act.current() });
    return () => { usables.delete(id); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, label, radius]);
  const click = (e: ThreeEvent<MouseEvent>) => { if (e.delta < 6 && (e.distance < radius + 6 || getState().view === 'tour')) { e.stopPropagation(); act.current(); } };
  return <group ref={ref} {...group} onClick={click} onPointerOver={(e) => { if (getState().view === 'tour') { e.stopPropagation(); setState({ focus: { id, label } }); } }} onPointerOut={() => { if (getState().view === 'tour' && getState().focus?.id === id) setState({ focus: null }); }}>{children}</group>;
}
