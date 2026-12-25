'use client';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import Exterior, { plazaObstacles } from './arch/Exterior';
import Sky, { fogArgs } from './arch/Sky';
import Arena from './arch/Arena';
import Entrance from './arch/Entrance';
import Door from './arch/Door';
import RoomShell from './arch/RoomShell';
import Origins, { obstacles as o1 } from './rooms/Origins';
import Research, { obstacles as o2 } from './rooms/Research';
import Engines, { obstacles as o3 } from './rooms/Engines';
import Observatory, { obstacles as o4 } from './rooms/Observatory';
import Victories, { obstacles as o5 } from './rooms/Victories';
import Library, { obstacles as o6 } from './rooms/Library';
import Life, { obstacles as o7 } from './rooms/Life';
import Exhibit from './shared/Exhibit';
import Picture from './shared/Picture';
import { seats } from './shared/materials';
import Player from './Player';
import Hud from './ui/Hud';
import { ARENA_R, bayAngle, bays, bayTransform, ROOM_R, START, type RoomId } from './layout';
import { getState, setState, usePalazzo } from './store';
import { disposeMusic, playDoor, playPage, setPlace, startMusic, stopMusic } from './audio/score';
import { artworks, type Artwork } from '@/content/palazzo-art';

const contents: Record<RoomId, () => React.ReactNode> = { origins: Origins, research: Research, engines: Engines, observatory: Observatory, victories: Victories, library: Library, life: Life };
const obstacles = { plaza: plazaObstacles, origins: o1, research: o2, engines: o3, observatory: o4, victories: o5, library: o6, life: o7 };

function Painting({ art, maxW, maxH, ...at }: { art: Artwork; maxW: number; maxH: number; position: [number, number, number]; rotation: [number, number, number] }) {
  return (
    <Exhibit id={`art/${art.id}`} label={`Look at “${art.title}”`} radius={4} anchor={[0, 0, 0]} {...at}
      panel={{ kicker: `${art.artist} · ${art.year}`, title: art.title, body: art.note, image: art.src, href: art.href, hrefLabel: `See it at ${art.museum}`, credit: `${art.museum}. ${art.licence}.` }}>
      <Picture src={art.src} aspect={art.w / art.h} maxW={maxW} maxH={maxH} />
    </Exhibit>
  );
}

function Room({ id }: { id: RoomId }) {
  const bay = bays.find((b) => b.id === id)!; const Contents = contents[id];
  const art = artworks.filter((a) => a.hall === id).slice(0, 2);
  return (
    <RoomShell bay={bay} lit={false}>
      <Contents />
      {art.map((a, i) => <Painting key={a.id} art={a} maxW={2} maxH={2.6} position={[i ? -4.6 : 4.6, 2.3, 0.22]} rotation={[0, 0, 0]} />)}
    </RoomShell>
  );
}

/** Rooms exist only while their door is open, or the visitor is walking up to it. */
function Rooms() {
  const open = usePalazzo((s) => s.open); const place = usePalazzo((s) => s.place);
  const [near, setNear] = useState<RoomId | null>(null);
  const { camera } = useThree(); const t = useRef(0);
  useFrame((_, dt) => {
    if ((t.current += dt) < 0.25) return; t.current = 0;
    if (getState().place !== 'arena') return;
    let found: RoomId | null = null;
    for (const b of bays) { const [x, , z] = bayTransform(b.bay, ARENA_R).position; if (Math.hypot(camera.position.x - x, camera.position.z - z) < 7) found = b.id; }
    setNear(found);
  });
  return <>{bays.filter((b) => open.has(b.id) || b.id === place || b.id === near).map((b) => <Suspense key={b.id} fallback={null}><Room id={b.id} /></Suspense>)}</>;
}

/** One lamp for the whole building, moved to the room in use: a constant light count means no shader recompiles when doors open. */
function Lamp() {
  const place = usePalazzo((s) => s.place), open = usePalazzo((s) => s.open);
  const bay = bays.find((b) => b.id === place) ?? [...bays].reverse().find((b) => open.has(b.id));
  const at = bay ? bayTransform(bay.bay, ROOM_R + 9).position : [0, 0, 0];
  return <pointLight color="#ffd9a0" intensity={bay ? 75 : 0} distance={17} decay={1.6} position={[at[0], 5.4, at[2]]} />;
}

/** Tiers of stone seating that roof the rooms; only ever seen from above. */
function Terraces() {
  const geo = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i < 10; i++) { pts.push(new THREE.Vector2(20 + i * 2, 12.5 + i * 0.9), new THREE.Vector2(22 + i * 2, 12.5 + i * 0.9)); }
    const g = new THREE.LatheGeometry(pts, 96).toNonIndexed(); g.computeVertexNormals(); return g;
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  return <mesh geometry={geo} material={seats()} />;
}

function World() {
  const place = usePalazzo((s) => s.place); const gate = usePalazzo((s) => s.open.has('gate'));
  const sky = usePalazzo((s) => s.view === 'sky');
  const outside = sky || place === 'plaza' || place === 'entrance';
  const niches = [0, 7, 1, 6, 2, 5]; // the arches between doors, nearest the entrance first
  const hung = useMemo(() => artworks.filter((a) => a.hall === 'arena').slice(0, 6), []);
  return (
    <>
      <fog attach="fog" args={fogArgs} />
      <Sky />
      <group visible={outside}><Exterior /></group>
      <Entrance />
      <Lamp />
      <Arena />
      {sky && <Terraces />}
      <group visible={sky || place !== 'plaza' || gate}>
        {bays.map((b) => <Door key={b.id} id={b.id} bay={b.bay} />)}
        {hung.map((a, i) => { const t = bayTransform(niches[i] + 0.5, ARENA_R - 0.12); return <Painting key={a.id} art={a} maxW={2.5} maxH={3} position={[t.position[0], 2.6, t.position[2]]} rotation={[0, bayAngle(niches[i] + 0.5) + Math.PI, 0]} />; })}
      </group>
      <Rooms />
    </>
  );
}

/** Lower the resolution when the machine struggles, so walking stays smooth. */
function Adaptive({ onReady }: { onReady: () => void }) {
  const setDpr = useThree((s) => s.setDpr); const m = useRef({ n: 0, t: 0, dpr: Math.min(typeof devicePixelRatio === 'number' ? devicePixelRatio : 1, 1.5), ready: 0 });
  useFrame((_, dt) => {
    const s = m.current;
    if (s.ready < 3 && ++s.ready === 3) onReady();
    if (dt > 0.5) return;
    s.n++; s.t += dt;
    if (s.t < 2) return;
    const fps = s.n / s.t; s.n = s.t = 0;
    if (fps < 30 && s.dpr > 0.6) setDpr((s.dpr = Math.max(0.6, s.dpr * 0.8)));
  });
  return null;
}

function Sound() {
  const music = usePalazzo((s) => s.music), started = usePalazzo((s) => s.started), place = usePalazzo((s) => s.place), open = usePalazzo((s) => s.open), panel = usePalazzo((s) => s.panel);
  const doors = useRef(open);
  useEffect(() => { if (started && music) void startMusic(); else stopMusic(); }, [started, music]);
  useEffect(() => { setPlace(place); }, [place]);
  useEffect(() => { if (doors.current !== open) { doors.current = open; if (getState().music) playDoor(); } }, [open]);
  useEffect(() => { if (panel && getState().music) playPage(); }, [panel]);
  useEffect(() => () => disposeMusic(), []);
  return null;
}

export default function Palazzo() {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (new URLSearchParams(location.search).has('debug')) Object.assign(window, { __palazzo: { getState, setState } });
    return () => setState({ started: false, open: new Set(), place: 'plaza', focus: null, panel: null, music: false, view: 'walk', travel: null });
  }, []);
  return (
    <div className="fixed inset-0 z-[70] select-none overflow-hidden bg-paper-2">
      <Canvas dpr={[0.6, 1.25]} camera={{ fov: 62, near: 0.1, far: 900, position: [START.x, 1.7, START.z] }} gl={{ antialias: true, powerPreference: 'high-performance' }} aria-label="A walkable 3D colosseum. Press M for a list of rooms.">
        <World />
        <Player obstacles={obstacles} />
        <Adaptive onReady={() => setLoading(false)} />
      </Canvas>
      <Sound />
      <Hud loading={loading} />
    </div>
  );
}
