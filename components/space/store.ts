'use client';
import { useSyncExternalStore } from 'react';
import { START, type Place } from './world';

export interface Panel { title: string; kicker?: string; body: string; href?: string; hrefLabel?: string; image?: string; credit?: string }
export type Stop = Exclude<Place, 'wilds'>;
export interface SpaceState {
  phase: 'title' | 'crash' | 'play'; // title card, the crash film, then walking around
  place: Place;
  focus: { id: string; label: string } | null;
  panel: Panel | null; // movement pauses while a panel is open
  found: ReadonlySet<Place>; // places visited, for the mission log
  music: boolean;
  view: 'tour' | 'walk' | 'orbit'; // looking at one place at a time (the default), on foot, or circling the site from above
  stop: Stop; // the place the tour is showing
  carrying: string | null; // label of the physics object in hand
  travel: Place | null; // set to teleport; the player clears it
}
export const initial: SpaceState = { phase: 'title', place: 'crash', focus: null, panel: null, found: new Set(), music: false, view: 'tour', stop: 'crash', carrying: null, travel: null };
let state = initial;
const subs = new Set<() => void>();
export const getState = () => state;
export function setState(patch: Partial<SpaceState>) { state = { ...state, ...patch }; subs.forEach((f) => f()); }
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
/** Select primitives or stable references only. */
export function useSpace<T>(sel: (s: SpaceState) => T): T { return useSyncExternalStore(subscribe, () => sel(state), () => sel(state)); }

/** Touch stick, written by the HUD: x = strafe right, y = forward, -1..1. jump is held down while true. */
export const input = { x: 0, y: 0, jump: false };
/** Live pose, written by the player every frame. Read it in useFrame; never put it in React state. y is the FEET height. */
export const pose = { x: START.x, y: 0, z: START.z, yaw: START.yaw, pitch: 0, vx: 0, vy: 0, vz: 0, grounded: true };

export interface Usable { id: string; label: string; x: number; y: number; z: number; radius: number; activate: () => void }
export const usables = new Map<string, Usable>();
export function activateFocused() { const f = state.focus; if (f) usables.get(f.id)?.activate(); }

/** Things happening in the world that sound and HUD react to. */
export type Cue = 'step' | 'jump' | 'land' | 'throw' | 'pickup' | 'bump' | 'open' | 'impact' | 'launch';
const cues = new Set<(c: Cue, strength: number) => void>();
export const cue = (c: Cue, strength = 1) => cues.forEach((f) => f(c, strength));
export const onCue = (f: (c: Cue, strength: number) => void) => { cues.add(f); return () => { cues.delete(f); }; };
