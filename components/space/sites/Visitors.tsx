'use client';
// Real spacecraft among the fiction: 3D models published by NASA, placed around the crash site. Sources and licences are in content/space-assets.ts.
import { Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { useFrame, useLoader } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import Exhibit from '../shared/Exhibit';
import type { Panel } from '../store';
import { siteToWorld, sites, siteYaw, terrain, type Obstacle } from '../world';

const site = (id: string) => sites.find((s) => s.id === id)!;
const MODEL = 'Model: NASA 3D Resources.';
const ROVER = { x: 3.6, z: 34.5, yaw: 0.75 }, SUIT = { x: 9.6, z: 34, yaw: 0.15 };
const DISH = { ...siteToWorld(site('origins'), -30, -34), yaw: siteYaw(site('origins')) + 0.5 }, HUBBLE = siteToWorld(site('library'), -19, -34);
export const obstacles: Obstacle[] = [[ROVER.x, ROVER.z, 1.9], [SUIT.x, SUIT.z, 0.6], [DISH.x, DISH.z, 6]];

const panels: Record<'rover' | 'suit' | 'dish' | 'hubble', Panel> = {
  rover: { kicker: 'A real explorer', title: 'The Perseverance rover', body: 'Perseverance landed on Mars in February 2021. It is about the size of a car. It looks for signs of ancient life and collects samples of rock.', href: 'https://science.nasa.gov/mission/mars-2020-perseverance/', hrefLabel: 'Read about the mission at NASA', credit: MODEL },
  suit: { kicker: 'A real explorer', title: 'One step on another world', image: '/space/real/moon-bootprint.webp', body: 'This is a print left in the dust of the Moon by a boot during Apollo 11, in July 1969.', credit: `${MODEL} Photo: NASA, AS11-40-5877.` },
  dish: { kicker: 'A real listener', title: 'Listening for a faint signal', body: 'Dishes like this one, 70 metres across, belong to NASA’s Deep Space Network. They pick up the very faint signals of spacecraft far from Earth. It is shown smaller here so it fits the valley.', href: 'https://www.nasa.gov/communicating-with-missions/dsn/', hrefLabel: 'Read about the network at NASA', credit: MODEL },
  hubble: { kicker: 'A real library of the sky', title: 'The Hubble Space Telescope', image: '/space/real/helix-nebula.webp', body: 'Hubble has watched the sky from above Earth’s atmosphere since 1990. The picture shows the Helix Nebula, the glowing remains of a star like the Sun, seen by two other NASA telescopes, Spitzer and GALEX.', href: 'https://science.nasa.gov/mission/hubble/', hrefLabel: 'Read about Hubble at NASA', credit: `${MODEL} Photo: NASA/JPL-Caltech.` },
};

/** Loads a model and gives it the same cheap lighting as the rest of the planet. */
function Model({ file }: { file: string }) {
  const { scene } = useLoader(GLTFLoader, `/space/real/${file}.glb`);
  const own = useMemo(() => {
    const copy = scene.clone(), made = new Map<THREE.Material, THREE.Material>();
    copy.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const from = o.material as THREE.MeshStandardMaterial;
      if (!made.has(from)) made.set(from, new THREE.MeshLambertMaterial({ map: from.map, color: from.color, side: from.side, vertexColors: from.vertexColors }));
      o.material = made.get(from)!;
    });
    return { copy, made };
  }, [scene]);
  useEffect(() => () => own.made.forEach((m) => m.dispose()), [own]);
  return <primitive object={own.copy} />;
}

/** Drifts slowly end over end, high above the Archive. */
function Drift({ children }: { children: ReactNode }) {
  const ref = useRef<THREE.Group>(null), still = useRef(false);
  useEffect(() => { still.current = matchMedia('(prefers-reduced-motion: reduce)').matches; }, []);
  useFrame((_, dt) => { if (ref.current && !still.current) ref.current.rotation.y += Math.min(dt, 0.1) * 0.05; });
  return <group ref={ref} rotation={[0.5, 0.6, 1.05]}>{children}</group>;
}

export default function Visitors() {
  return (
    <>
      <Exhibit id="crash/rover" label="Meet the Perseverance rover" panel={panels.rover} radius={4.5} anchor={[0, 1.2, 0]} position={[ROVER.x, terrain(ROVER.x, ROVER.z), ROVER.z]} rotation={[0, ROVER.yaw, 0]}><Suspense><Model file="rover" /></Suspense></Exhibit>
      <Exhibit id="crash/astronaut" label="Look at the astronaut" panel={panels.suit} position={[SUIT.x, terrain(SUIT.x, SUIT.z), SUIT.z]} rotation={[0, SUIT.yaw, 0]}><Suspense><Model file="astronaut" /></Suspense></Exhibit>
      <Exhibit id="origins/dish" label="Look up at the radio dish" panel={panels.dish} radius={11} position={[DISH.x, terrain(DISH.x, DISH.z) - 0.4, DISH.z]} rotation={[0, DISH.yaw, 0]} scale={0.34}><Suspense><Model file="dish" /></Suspense></Exhibit>
      <Exhibit id="library/hubble" label="Look at the Hubble telescope" panel={panels.hubble} radius={12} position={[HUBBLE.x, 15, HUBBLE.z]}><Drift><Suspense><Model file="telescope" /></Suspense></Drift></Exhibit>
    </>
  );
}
