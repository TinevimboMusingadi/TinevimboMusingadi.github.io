'use client';
import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { bays, bayAngle, EYE, locate, ROOM_R, START, type Obstacle, type RoomId } from './layout';
import { getState, input, setState, usables, usePalazzo, type Place } from './store';
import { playStep } from './audio/score';

const keys = new Set<string>();
/** The guided tour: where to stand and look, t running 0..1 during each stop. All on walkable floor, so it can be left at any moment. */
const smooth = (t: number) => t * t * (3 - 2 * t);
const roomStop = (id: RoomId): Stop => {
  const a = bayAngle(bays.find((b) => b.id === id)!.bay);
  return { place: id, secs: 11, pose: (t) => { const r = ROOM_R + 1.2 + smooth(t) * 3.6; return [Math.sin(a) * r, Math.cos(a) * r, a + Math.PI + Math.sin(t * Math.PI * 2) * 0.75, 0.04]; } };
};
interface Stop { place: Place; secs: number; pose: (t: number) => [x: number, z: number, yaw: number, pitch: number] }
const TOUR: Stop[] = [
  { place: 'plaza', secs: 9, pose: (t) => [0, START.z - smooth(t) * 21, 0, 0.2 + smooth(t) * 0.14] },
  { place: 'entrance', secs: 7, pose: (t) => [0, 39.5 - smooth(t) * 20, 0, 0.06] },
  { place: 'arena', secs: 15, pose: (t) => { const a = smooth(t) * Math.PI * 2; return [Math.sin(a) * 12.5, Math.cos(a) * 12.5, a, 0.16]; } },
  ...bays.map((b) => roomStop(b.id)),
];

const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'];
const has = (...k: string[]) => k.some((x) => keys.has(x));

export default function Player({ obstacles }: { obstacles: Partial<Record<RoomId | 'plaza', Obstacle[]>> }) {
  const { camera, gl } = useThree();
  const travel = usePalazzo((s) => s.travel);
  const p = useRef({ x: START.x, z: START.z, yaw: 0, pitch: 0.12, vx: 0, vz: 0, bob: 0, tick: 0, stride: 0, orbit: 0.5, stop: -1, t: 0 });

  useEffect(() => {
    if (!travel) return;
    const s = p.current; const bay = bays.find((b) => b.id === travel);
    s.vx = s.vz = 0; s.pitch = 0;
    if (bay) {
      const a = bayAngle(bay.bay), r = ROOM_R + 1.6;
      s.x = Math.sin(a) * r; s.z = Math.cos(a) * r; s.yaw = a + Math.PI;
      setState({ open: new Set([...getState().open, bay.id]), place: bay.id, panel: null, focus: null, travel: null, view: 'walk' });
    } else {
      if (travel === 'plaza') { s.x = START.x; s.z = START.z; s.pitch = 0.12; } else { s.x = 0; s.z = travel === 'entrance' ? 36 : 15; }
      s.yaw = 0;
      setState({ place: travel, panel: null, focus: null, travel: null, view: 'walk' });
    }
  }, [travel]);

  useEffect(() => {
    const el = gl.domElement; let id: number | null = null, lx = 0, ly = 0;
    const down = (e: PointerEvent) => { if (id !== null) return; id = e.pointerId; lx = e.clientX; ly = e.clientY; el.setPointerCapture(id); if (getState().view === 'tour') setState({ view: 'walk' }); };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id || !getState().started) return;
      if (getState().view === 'sky') { p.current.orbit -= (e.clientX - lx) * 0.005; lx = e.clientX; return; }
      const k = e.pointerType === 'touch' ? 0.0052 : 0.0036; const s = p.current;
      s.yaw += (e.clientX - lx) * k; s.pitch = Math.max(-1.1, Math.min(1.25, s.pitch + (e.clientY - ly) * k)); lx = e.clientX; ly = e.clientY;
    };
    const up = (e: PointerEvent) => { if (e.pointerId === id) id = null; };
    const typing = (t: EventTarget | null) => t instanceof HTMLElement && !!t.closest('input,textarea,select,[role=dialog]');
    const kd = (e: KeyboardEvent) => { if (!MOVE.includes(e.code) || e.ctrlKey || e.metaKey || e.altKey || typing(e.target) || !getState().started) return; if (getState().view !== 'walk') setState({ view: 'walk' }); keys.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault(); };
    const ku = (e: KeyboardEvent) => keys.delete(e.code);
    const clear = () => { keys.clear(); id = null; };
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); window.addEventListener('blur', clear);
    return () => {
      clear(); el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('blur', clear);
    };
  }, [gl]);

  const reduced = useRef(false);
  useEffect(() => { reduced.current = matchMedia('(prefers-reduced-motion: reduce)').matches; }, []);

  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.1), s = p.current, st = getState();
    if (st.view !== 'tour') s.stop = -1;
    if (st.view !== 'walk' && (input.x || input.y)) { setState({ view: 'walk' }); return; }
    if (st.view === 'sky') {
      if (!reduced.current) s.orbit += dt * 0.06;
      camera.position.set(Math.sin(s.orbit) * 74, 54, Math.cos(s.orbit) * 74); camera.lookAt(0, 2, 0);
      if (st.focus) setState({ focus: null });
      return;
    }
    if (st.view === 'tour') {
      s.t += dt;
      if (s.stop < 0 || s.t >= TOUR[s.stop].secs) {
        s.stop++; s.t = 0; s.vx = s.vz = 0;
        if (s.stop >= TOUR.length) { s.stop = -1; setState({ travel: 'arena' }); return; }
        const at = TOUR[s.stop].place, room = bays.some((b) => b.id === at);
        setState({ place: at, focus: null, panel: null, open: new Set(room ? ['gate', at] : ['gate']) });
      }
      const stop = TOUR[s.stop]; [s.x, s.z, s.yaw, s.pitch] = stop.pose(reduced.current ? 0.5 : s.t / stop.secs);
      camera.position.set(s.x, EYE, s.z); camera.rotation.set(s.pitch, s.yaw, 0, 'YXZ');
      if ((s.tick += dt) > 0.1) { s.tick = 0; window.dispatchEvent(new CustomEvent('palazzo:pose', { detail: { x: s.x, z: s.z, yaw: s.yaw } })); }
      return;
    }
    const live = st.started && !st.panel;
    let f = 0, r = 0;
    if (live) {
      f = (has('KeyW', 'ArrowUp') ? 1 : 0) - (has('KeyS', 'ArrowDown') ? 1 : 0) + input.y;
      r = (has('KeyD') ? 1 : 0) - (has('KeyA') ? 1 : 0) + input.x;
      s.yaw += ((has('ArrowLeft') ? 1 : 0) - (has('ArrowRight') ? 1 : 0)) * 1.7 * dt;
      const len = Math.hypot(f, r); if (len > 1) { f /= len; r /= len; }
    }
    const speed = (st.place === 'plaza' ? 7 : 4.4) * (has('ShiftLeft', 'ShiftRight') ? 1.8 : 1);
    const sin = Math.sin(s.yaw), cos = Math.cos(s.yaw), ease = 1 - Math.exp(-9 * dt);
    s.vx += ((-sin * f + cos * r) * speed - s.vx) * ease;
    s.vz += ((-cos * f - sin * r) * speed - s.vz) * ease;

    // walk in short sub-steps so a slow frame can't tunnel through a wall; slide along whatever blocks the way
    const dist = Math.hypot(s.vx, s.vz) * dt, n = Math.max(1, Math.ceil(dist / 0.25));
    let here: Place | null = locate(s.x, s.z, st.open, obstacles), moved = 0;
    if (!here) { // a door closed on the visitor: step to the nearest free spot
      search: for (let rad = 0.3; rad < 6; rad += 0.3) for (let i = 0; i < 16; i++) {
        const x = s.x + Math.cos((i / 8) * Math.PI) * rad, z = s.z + Math.sin((i / 8) * Math.PI) * rad;
        if ((here = locate(x, z, st.open, obstacles))) { s.x = x; s.z = z; break search; }
      }
    }
    for (let i = 0; i < n && dist > 0.0004; i++) {
      const dx = (s.vx * dt) / n, dz = (s.vz * dt) / n;
      for (const turn of [0, 0.5, -0.5, 1, -1, 1.35, -1.35]) {
        const c = Math.cos(turn), q = Math.sin(turn), x = s.x + (dx * c - dz * q) * c, z = s.z + (dx * q + dz * c) * c;
        const at = locate(x, z, st.open, obstacles);
        if (at) { moved += Math.hypot(x - s.x, z - s.z); s.x = x; s.z = z; here = at; break; }
      }
    }
    s.stride += moved;
    if (s.stride > 1.9) { s.stride = 0; if (st.music) playStep('stone'); }
    if (!reduced.current) s.bob += moved * 3.3;
    camera.position.set(s.x, EYE + (reduced.current ? 0 : Math.sin(s.bob) * 0.028), s.z);
    camera.rotation.set(s.pitch, s.yaw, 0, 'YXZ');

    s.tick += dt;
    if (s.tick < 0.1) return;
    s.tick = 0;
    if (keys.size && document.activeElement?.closest('[role=dialog]')) keys.clear(); // the plan or a page is open
    window.dispatchEvent(new CustomEvent('palazzo:pose', { detail: { x: s.x, z: s.z, yaw: s.yaw } }));
    if (here && here !== st.place) {
      // walking into a room closes the other doors, so only one room is ever drawn from inside
      const room = bays.some((b) => b.id === here);
      setState({ place: here, open: room ? new Set([here, ...(st.open.has('gate') ? ['gate'] : [])]) : st.open });
    }
    let best: { id: string; label: string } | null = null, score = Infinity;
    if (live) usables.forEach((u) => {
      const dx = u.x - s.x, dz = u.z - s.z, d = Math.hypot(dx, dz);
      if (d > u.radius) return;
      const facing = d < 0.4 ? 1 : (-sin * dx - cos * dz) / d;
      if (facing < 0.25) return;
      const v = d - facing * 2.2; if (v < score) { score = v; best = u; }
    });
    const b = best as { id: string; label: string } | null, cur = st.focus;
    if (b?.id !== cur?.id || b?.label !== cur?.label) setState({ focus: b && { id: b.id, label: b.label } });
  });
  return null;
}
