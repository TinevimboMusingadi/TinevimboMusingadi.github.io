'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import Cosmos, { fogArgs } from './sky/Cosmos';
import Planet, { obstacles as rocks } from './planet/Planet';
import Wreck from './ship/Wreck';
import Interior, { obstacles as inside } from './ship/Interior';
import CrashFilm from './ship/CrashFilm';
import Bodies from './physics/Bodies';
import Origins, { obstacles as o1 } from './sites/Origins';
import Research, { obstacles as o2 } from './sites/Research';
import Engines, { obstacles as o3 } from './sites/Engines';
import Physics, { obstacles as o4 } from './sites/Physics';
import Victories, { obstacles as o5 } from './sites/Victories';
import Library, { obstacles as o6 } from './sites/Library';
import Life, { obstacles as o7 } from './sites/Life';
import Player from './Player';
import Visitors, { obstacles as o8 } from './sites/Visitors';
import Hud from './ui/Hud';
import { siteToWorld, siteTransform, sites, type Obstacle, type SiteId } from './world';
import { getState, initial, onCue, pose, setState, useSpace } from './store';
import { disposeMusic, playCue, setPhase, setPlace, startMusic, stopMusic } from './audio/score';

const parts: Record<SiteId, [() => React.ReactNode, Obstacle[]]> = { origins: [Origins, o1], research: [Research, o2], engines: [Engines, o3], physics: [Physics, o4], victories: [Victories, o5], library: [Library, o6], life: [Life, o7] };

function World() {
  const phase = useSpace((s) => s.phase);
  const solids = useMemo<Obstacle[]>(() => [...rocks, ...inside, ...o8, ...sites.flatMap((s) => parts[s.id][1].map(([x, z, r]): Obstacle => { const p = siteToWorld(s, x, z); return [p.x, p.z, r]; }))], []);
  return (
    <>
      <fog attach="fog" args={fogArgs} />
      <Cosmos />
      <Planet />
      <Wreck />
      <Interior />
      {sites.map((s) => { const Site = parts[s.id][0]; return <group key={s.id} {...siteTransform(s)}><Site /></group>; })}
      <Visitors />
      {phase === 'crash' && <CrashFilm onDone={() => setState({ phase: 'play' })} />}
      <Player solids={solids} />
      <Bodies obstacles={solids} />
    </>
  );
}

/** Lower the resolution when the machine struggles, so walking stays smooth. */
function Adaptive({ onReady }: { onReady: () => void }) {
  const setDpr = useThree((s) => s.setDpr), gl = useThree((s) => s.gl); const m = useRef({ n: 0, t: 0, dpr: 1.25, ready: 0 });
  useFrame((_, dt) => {
    const s = m.current;
    if (s.ready < 4 && ++s.ready === 4) onReady();
    if (dt > 0.5) return;
    s.n++; s.t += dt;
    if (s.t < 2) return;
    const fps = s.n / s.t; s.n = s.t = 0;
    if (fps < 34 && s.dpr > 0.6) setDpr((s.dpr = Math.max(0.6, s.dpr * 0.82)));
  });
  useEffect(() => { if (new URLSearchParams(location.search).has('debug')) Object.assign(window, { __space: { getState, setState, pose, info: () => ({ calls: gl.info.render.calls, tris: gl.info.render.triangles, dpr: +m.current.dpr.toFixed(2) }) } }); }, [gl]);
  return null;
}

function Sound() {
  const music = useSpace((s) => s.music), phase = useSpace((s) => s.phase), place = useSpace((s) => s.place), panel = useSpace((s) => s.panel);
  useEffect(() => { if (phase !== 'title' && music) void startMusic(); else stopMusic(); }, [phase, music]);
  useEffect(() => { setPhase(phase); }, [phase]);
  useEffect(() => { setPlace(place); }, [place]);
  useEffect(() => { if (panel && getState().music) playCue('open', 1); }, [panel]);
  useEffect(() => onCue((c, k) => { if (getState().music) playCue(c, k); }), []);
  useEffect(() => () => disposeMusic(), []);
  return null;
}

export default function Space() {
  const [loading, setLoading] = useState(true);
  useEffect(() => () => setState(initial), []);
  return (
    <div className="space-world fixed inset-0 z-[70] select-none overflow-hidden bg-[#05060f]">
      <Canvas dpr={[0.6, 1.25]} camera={{ fov: 66, near: 0.1, far: 1200, position: [14, 7, 46] }} gl={{ antialias: true, powerPreference: 'high-performance' }} aria-label="A crash site on another planet, in 3D. Press M for a list of places.">
        <World />
        <Adaptive onReady={() => setLoading(false)} />
      </Canvas>
      <Sound />
      <Hud loading={loading} />
    </div>
  );
}
