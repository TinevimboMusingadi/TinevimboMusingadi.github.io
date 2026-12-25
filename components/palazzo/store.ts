'use client';
import { useSyncExternalStore } from 'react';
import type { RoomId } from './layout';

export type Place = 'plaza' | 'entrance' | 'arena' | RoomId;
export interface Panel { title: string; kicker?: string; body: string; href?: string; hrefLabel?: string; image?: string; credit?: string }
export interface PalazzoState {
  started: boolean; // visitor pressed Enter
  open: ReadonlySet<string>; // open doors: RoomIds and 'gate'
  place: Place;
  focus: { id: string; label: string } | null; // nearest usable thing, shown as a prompt
  panel: Panel | null; // open reading panel; movement pauses while it is open
  music: boolean;
  view: 'walk' | 'sky' | 'tour'; // on foot, circling above the building, or the guided tour
  travel: Place | null; // set to teleport; the player clears it
}
let state: PalazzoState = { started: false, open: new Set(), place: 'plaza', focus: null, panel: null, music: false, view: 'walk', travel: null };
const subs = new Set<() => void>();
export const getState = () => state;
export function setState(patch: Partial<PalazzoState>) { state = { ...state, ...patch }; subs.forEach((f) => f()); }
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
/** Select primitives or stable references only (never build a new object in the selector). */
export function usePalazzo<T>(sel: (s: PalazzoState) => T): T {
  return useSyncExternalStore(subscribe, () => sel(state), () => sel(state));
}
export function toggleDoor(id: string) {
  const open = new Set(state.open);
  if (open.has(id)) open.delete(id); else open.add(id);
  setState({ open });
}

/** Virtual joystick / touch input, written by the HUD and read by the player. x = strafe right, y = forward, each -1..1. */
export const input = { x: 0, y: 0 };

export interface Usable { id: string; label: string; x: number; y: number; z: number; radius: number; activate: () => void }
export const usables = new Map<string, Usable>();
/** Use whatever is in focus (E key, Enter, or the on-screen button). */
export function activateFocused() { const f = state.focus; if (f) usables.get(f.id)?.activate(); }
