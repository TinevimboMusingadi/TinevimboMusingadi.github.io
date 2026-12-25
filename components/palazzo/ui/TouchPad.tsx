'use client';
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { input } from '../store';

/** Live media query; false while rendering on the server. */
export function useMedia(query: string) {
  const sub = useCallback((f: () => void) => { const m = matchMedia(query); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, [query]);
  return useSyncExternalStore(sub, () => matchMedia(query).matches, () => false);
}
export const useCoarse = () => useMedia('(pointer: coarse)');

const REACH = 44; // px the knob travels from the centre
const DEAD = 0.12;

/** Thumb pad for walking. Unmounting it (a panel opens, the plan opens) always stops the visitor. */
export default function TouchPad() {
  const coarse = useCoarse();
  return coarse ? <Pad /> : null;
}

function Pad() {
  const base = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = base.current; if (!el) return;
    let id: number | null = null;
    const put = (x: number, y: number) => {
      input.x = x; input.y = y;
      if (knob.current) knob.current.style.transform = `translate(${x * REACH}px, ${-y * REACH}px)`;
    };
    const steer = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      let x = (e.clientX - r.left - r.width / 2) / REACH, y = -(e.clientY - r.top - r.height / 2) / REACH;
      const len = Math.hypot(x, y);
      if (len > 1) { x /= len; y /= len; }
      if (len < DEAD) x = y = 0;
      put(x, y);
    };
    const down = (e: PointerEvent) => { e.stopPropagation(); e.preventDefault(); if (id !== null) return; id = e.pointerId; el.setPointerCapture(id); steer(e); };
    const move = (e: PointerEvent) => { e.stopPropagation(); if (e.pointerId === id) steer(e); };
    const up = (e: PointerEvent) => { e.stopPropagation(); if (e.pointerId === id) { id = null; put(0, 0); } };
    const reset = () => { id = null; put(0, 0); };
    const hush = (e: Event) => { e.stopPropagation(); e.preventDefault(); };
    const ends = ['pointerup', 'pointercancel', 'lostpointercapture'] as const;
    const touches = ['touchstart', 'touchmove', 'contextmenu'] as const;
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move);
    ends.forEach((n) => el.addEventListener(n, up));
    touches.forEach((n) => el.addEventListener(n, hush, { passive: false }));
    window.addEventListener('blur', reset);
    return () => {
      reset();
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move);
      ends.forEach((n) => el.removeEventListener(n, up));
      touches.forEach((n) => el.removeEventListener(n, hush));
      window.removeEventListener('blur', reset);
    };
  }, []);
  return (
    <div
      ref={base}
      aria-hidden
      className="pointer-events-auto absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-[max(1.25rem,env(safe-area-inset-left))] grid size-32 touch-none select-none place-items-center rounded-full border border-ink/40 bg-paper/75 shadow-[0_8px_24px_-10px_rgba(59,42,26,0.7)]"
    >
      <svg viewBox="0 0 128 128" className="absolute inset-0 size-full">
        <circle cx="64" cy="64" r="54" className="ink-stroke ink-faint" strokeDasharray="2 5" />
        <path className="ink-stroke" d="M58 17 L64 10 L70 17 M58 111 L64 118 L70 111 M17 58 L10 64 L17 70 M111 58 L118 64 L111 70" />
      </svg>
      <div ref={knob} className="size-14 rounded-full border-2 border-ink/70 bg-paper-3 shadow-[inset_0_0_0_4px_rgba(168,130,58,0.35),0_4px_10px_-3px_rgba(59,42,26,0.6)]" />
    </div>
  );
}
