'use client';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { EYE, GRAVITY, groundAt, placeAt, PAD_R, SHIP, siteToWorld, sites, siteYaw, START, terrain, viewOf, WORLD_R, type Obstacle } from './world';
import { cue, getState, input, pose, setState, usables, useSpace, type Stop, type Usable } from './store';

const keys = new Set<string>();
const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'Space'];
const has = (...k: string[]) => k.some((x) => keys.has(x));
const JUMP = 3.4; // m/s: clears about 1.5 m and hangs for 1.7 s under 3.9 m/s^2
const inShip = (x: number, z: number) => Math.hypot(x, z) < SHIP.R + 1;
const STEP = 0.55; // tallest ledge walked up without jumping

/** `solids`: every obstacle in the world as a world-space circle. */
export default function Player({ solids }: { solids: Obstacle[] }) {
  const { camera, gl } = useThree();
  const travel = useSpace((s) => s.travel), phase = useSpace((s) => s.phase);
  const s = useRef({ bob: 0, stride: 0, tick: 0, orbit: 0.4, dip: 0 });
  const tour = useRef({ stop: null as Stop | null, k: 1, secs: 1, dist: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, dyaw: 0, dpitch: 0, t: 0 }); // a flight: where it left from, how far along it is, and how far the visitor has turned
  const reduced = useRef(false);
  useEffect(() => { reduced.current = matchMedia('(prefers-reduced-motion: reduce)').matches; }, []);

  useEffect(() => { // wake beside the wreck
    if (phase !== 'play' || getState().view !== 'walk') return;
    Object.assign(pose, { x: START.x, z: START.z, y: groundAt(START.x, START.z) ?? 0, yaw: START.yaw, pitch: 0.06, vx: 0, vy: 0, vz: 0, grounded: true });
  }, [phase]);

  useEffect(() => {
    if (!travel) return;
    if (getState().view !== 'walk') { setState({ travel: null, view: 'tour', ...(travel !== 'wilds' && { stop: travel }) }); return; } // on the tour, travelling is just another stop
    const site = sites.find((x) => x.id === travel);
    let x: number = START.x, z: number = START.z, yaw: number = START.yaw;
    if (site) { ({ x, z } = siteToWorld(site, 0, PAD_R - 0.5)); yaw = siteYaw(site); }
    else if (travel === 'ship') { x = 0; z = 8.5; yaw = 0; }
    Object.assign(pose, { x, z, yaw, pitch: 0.04, y: groundAt(x, z) ?? 0, vx: 0, vy: 0, vz: 0, grounded: true });
    const place = placeAt(x, z);
    setState({ travel: null, view: 'walk', panel: null, focus: null, place, found: new Set([...getState().found, place]) });
  }, [travel]);

  useEffect(() => {
    const el = gl.domElement; let id: number | null = null, lx = 0, ly = 0;
    const down = (e: PointerEvent) => { if (id !== null) return; id = e.pointerId; lx = e.clientX; ly = e.clientY; el.setPointerCapture(id); };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id || getState().phase !== 'play') return;
      const k = e.pointerType === 'touch' ? 0.0052 : 0.0036, dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
      if (getState().view === 'orbit') { s.current.orbit -= dx * 0.005; return; }
      if (getState().view === 'tour') { const t = tour.current; t.dyaw += dx * k; t.dpitch = Math.max(-1, Math.min(1, t.dpitch + dy * k)); return; }
      pose.yaw += dx * k; pose.pitch = Math.max(-1.2, Math.min(1.4, pose.pitch + dy * k));
    };
    const up = (e: PointerEvent) => { if (e.pointerId === id) id = null; };
    const busy = (t: EventTarget | null) => t instanceof HTMLElement && !!t.closest('input,textarea,select,[role=dialog]');
    const kd = (e: KeyboardEvent) => {
      if (!MOVE.includes(e.code) || e.ctrlKey || e.metaKey || e.altKey || busy(e.target) || getState().phase !== 'play' || getState().view === 'tour') return;
      if (e.code === 'Space' && e.target instanceof HTMLElement && e.target.closest('button,a')) return;
      if (getState().view === 'orbit') setState({ view: 'walk' });
      keys.add(e.code); if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    };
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

  const free = (x: number, z: number, y: number) => {
    if (Math.hypot(x, z) > WORLD_R) return null;
    const g = groundAt(x, z);
    if (g === null || g - y > STEP) return null;
    for (const [ox, oz, r] of solids) { const dx = x - ox, dz = z - oz, R = r + 0.35; if (dx * dx + dz * dz < R * R) return null; }
    return g;
  };

  useFrame((state, raw) => {
    const dt = Math.min(raw, 0.1), st = getState(), m = s.current;
    if (st.phase === 'crash') return; // the crash film has the camera
    if (st.phase === 'title' || st.view === 'orbit') {
      const title = st.phase === 'title';
      if (!reduced.current) m.orbit += dt * (title ? 0.018 : 0.05);
      const r = title ? 46 : 92, a = title ? 0.32 + Math.sin(m.orbit) * 0.22 : m.orbit;
      camera.position.set(Math.sin(a) * r, title ? 7 : 62, Math.cos(a) * r); camera.lookAt(0, title ? 11 : 0, title ? -20 : 0);
      tour.current.stop = null;
      if (st.focus) setState({ focus: null });
      return;
    }
    const t = tour.current;
    if (st.view === 'tour') {
      const to = viewOf(st.stop, camera instanceof THREE.PerspectiveCamera && camera.aspect < 0.8);
      if (t.stop !== st.stop) {
        const first = t.stop === null && t.t === 0, d = Math.hypot(to.x - camera.position.x, to.z - camera.position.z);
        const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
        Object.assign(t, { stop: st.stop, x: camera.position.x, y: camera.position.y, z: camera.position.z, yaw: e.y, pitch: e.x, dyaw: 0, dpitch: 0, dist: d, secs: Math.min(3.4, 1.5 + d / 60), k: first || reduced.current || inShip(to.x, to.z) !== inShip(camera.position.x, camera.position.z) ? 1 : 0 });
        setState({ focus: null, place: st.stop, found: new Set([...st.found, st.stop]) });
      }
      t.t += dt; t.k = Math.min(1, t.k + dt / t.secs);
      const k = t.k * t.k * (3 - 2 * t.k), turn = Math.atan2(Math.sin(to.yaw - t.yaw), Math.cos(to.yaw - t.yaw)), sway = reduced.current ? 0 : Math.sin(t.t * 0.25) * 0.02;
      const x = t.x + (to.x - t.x) * k, z = t.z + (to.z - t.z) * k, y = t.y + (to.y - t.y) * k + Math.sin(Math.PI * k) * t.dist * 0.2;
      camera.position.set(x, t.k < 1 ? Math.max(y, terrain(x, z) + 1.8) : y, z);
      pose.yaw = t.yaw + turn * k + t.dyaw + sway; pose.pitch = Math.max(-1.2, Math.min(1.4, t.pitch + (to.pitch - t.pitch) * k + t.dpitch));
      camera.rotation.set(pose.pitch, pose.yaw, 0, 'YXZ');
      Object.assign(pose, { x, z, y: camera.position.y - EYE, vx: 0, vy: 0, vz: 0, grounded: true });
      return;
    }
    t.stop = null;
    const live = !st.panel;
    let f = 0, r = 0;
    if (live) {
      f = (has('KeyW', 'ArrowUp') ? 1 : 0) - (has('KeyS', 'ArrowDown') ? 1 : 0) + input.y;
      r = (has('KeyD') ? 1 : 0) - (has('KeyA') ? 1 : 0) + input.x;
      pose.yaw += ((has('ArrowLeft') ? 1 : 0) - (has('ArrowRight') ? 1 : 0)) * 1.7 * dt;
      const len = Math.hypot(f, r); if (len > 1) { f /= len; r /= len; }
    }
    const speed = (st.place === 'ship' ? 3.6 : 6) * (has('ShiftLeft', 'ShiftRight') ? 1.8 : 1), sin = Math.sin(pose.yaw), cos = Math.cos(pose.yaw);
    const ease = 1 - Math.exp(-(pose.grounded ? 8 : 1.6) * dt); // little control in flight: momentum carries you
    pose.vx += ((-sin * f + cos * r) * speed - pose.vx) * ease; pose.vz += ((-cos * f - sin * r) * speed - pose.vz) * ease;

    const dist = Math.hypot(pose.vx, pose.vz) * dt, n = Math.max(1, Math.ceil(dist / 0.25));
    let moved = 0;
    for (let i = 0; i < n && dist > 0.0004; i++) {
      const dx = (pose.vx * dt) / n, dz = (pose.vz * dt) / n;
      for (const turn of [0, 0.5, -0.5, 1, -1, 1.35, -1.35]) {
        const c = Math.cos(turn), q = Math.sin(turn), x = pose.x + (dx * c - dz * q) * c, z = pose.z + (dx * q + dz * c) * c;
        if (free(x, z, pose.y) !== null) { moved += Math.hypot(x - pose.x, z - pose.z); pose.x = x; pose.z = z; break; }
      }
    }
    // gravity
    const ground = groundAt(pose.x, pose.z) ?? pose.y;
    if (pose.grounded && live && (has('Space') || input.jump)) { pose.vy = JUMP; pose.grounded = false; cue('jump'); }
    if (pose.grounded) { if (pose.y - ground > 0.45) { pose.grounded = false; pose.vy = 0; } else pose.y += (ground - pose.y) * (1 - Math.exp(-16 * dt)); }
    if (!pose.grounded) {
      pose.y += pose.vy * dt - 0.5 * GRAVITY * dt * dt; pose.vy -= GRAVITY * dt;
      if (st.place === 'ship' && Math.hypot(pose.x, pose.z) < 17 && pose.y > 3.4) { pose.y = 3.4; pose.vy = Math.min(0, pose.vy); } // cabin ceiling
      if (pose.y <= ground && pose.vy <= 0) { const v = -pose.vy; pose.y = ground; pose.vy = 0; pose.grounded = true; m.dip = Math.min(0.22, v * 0.05); cue('land', Math.min(1, v / 5)); }
    } else {
      m.stride += moved; if (m.stride > 2.3) { m.stride = 0; cue('step'); }
      if (!reduced.current) m.bob += moved * 2.7;
    }
    m.dip *= Math.exp(-7 * dt);
    camera.position.set(pose.x, pose.y + EYE - (reduced.current ? 0 : m.dip - Math.sin(m.bob) * 0.03), pose.z);
    camera.rotation.set(pose.pitch, pose.yaw, 0, 'YXZ');

    m.tick += dt;
    if (m.tick < 0.1) return;
    m.tick = 0;
    if (keys.size && document.activeElement?.closest('[role=dialog]')) keys.clear();
    const place = placeAt(pose.x, pose.z);
    if (place !== st.place || !st.found.has(place)) setState({ place, found: st.found.has(place) ? st.found : new Set([...st.found, place]) });
    let best: Usable | null = null, score = Infinity;
    if (live) usables.forEach((u) => {
      const dx = u.x - pose.x, dz = u.z - pose.z, d = Math.hypot(dx, dz);
      if (d > u.radius || Math.abs(u.y - pose.y - 1.2) > 5) return;
      const facing = d < 0.4 ? 1 : (-sin * dx - cos * dz) / d;
      if (facing < 0.25) return;
      const v = d - facing * 2.2; if (v < score) { score = v; best = u; }
    });
    const b = best as Usable | null, cur = st.focus;
    if (b?.id !== cur?.id || b?.label !== cur?.label) setState({ focus: b && { id: b.id, label: b.label } });
    void state;
  });
  return null;
}
