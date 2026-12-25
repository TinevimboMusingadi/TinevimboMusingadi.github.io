'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { pose } from '../store';
import type { Obstacle } from '../world';
import { buildPlanet } from './build';
import * as layout from './layout';
import { uniforms } from './materials';

/** Rocks, trees and wreckage that stop a walker, in world coordinates. */
export const obstacles: Obstacle[] = layout.obstacles;

export default function Planet() {
  const planet = useMemo(buildPlanet, []);
  const still = useRef(false);
  useEffect(() => { still.current = matchMedia('(prefers-reduced-motion: reduce)').matches; uniforms.uStill.value = still.current ? 1 : 0; return planet.dispose; }, [planet]);
  useFrame(({ gl }, dt) => {
    if (!still.current) uniforms.uTime.value += Math.min(dt, 0.1);
    uniforms.uPose.value.set(pose.x, pose.y, pose.z);
    uniforms.uFoot.value += (pose.y - uniforms.uFoot.value) * (1 - Math.exp(-1.5 * Math.min(dt, 0.1))); // spores don't hop when the visitor jumps
    uniforms.uPx.value = gl.domElement.height * 0.5;
  });
  return <primitive object={planet.group} />;
}
