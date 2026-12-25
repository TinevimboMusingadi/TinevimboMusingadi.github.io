'use client';
import { useEffect, useRef } from 'react';
import { input } from '../store';
import { useCoarse } from './kit';

const REACH = 44; // px the knob travels from the centre
const DEAD = 0.12;

/** Thumb stick and jump key. Unmounting them (a panel or the log opens) always stops the visitor. */
export default function TouchPad() {
  return useCoarse() ? <><Stick /><Jump /></> : null;
}

const hush = (e: Event) => { e.stopPropagation(); e.preventDefault(); };
/** Follows one pointer on `el`, and keeps the canvas behind and the browser's own gestures out of it. */
function hold(el: HTMLElement, on: (e: PointerEvent) => void, off: () => void) {
  let id: number | null = null;
  const down = (e: PointerEvent) => { hush(e); if (id !== null) return; id = e.pointerId; el.setPointerCapture(id); on(e); };
  const move = (e: PointerEvent) => { e.stopPropagation(); if (e.pointerId === id) on(e); };
  const reset = () => { id = null; off(); };
  const up = (e: PointerEvent) => { e.stopPropagation(); if (e.pointerId === id) reset(); };
  const ends = ['pointerup', 'pointercancel', 'lostpointercapture'] as const, touches = ['touchstart', 'touchmove', 'contextmenu'] as const;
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
}

function Stick() {
  const base = useRef<HTMLDivElement>(null), knob = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = base.current; if (!el) return;
    const put = (x: number, y: number) => { input.x = x; input.y = y; if (knob.current) knob.current.style.transform = `translate(${x * REACH}px, ${-y * REACH}px)`; };
    return hold(el, (e) => {
      const r = el.getBoundingClientRect();
      let x = (e.clientX - r.left - r.width / 2) / REACH, y = -(e.clientY - r.top - r.height / 2) / REACH;
      const len = Math.hypot(x, y);
      if (len > 1) { x /= len; y /= len; }
      if (len < DEAD) x = y = 0;
      put(x, y);
    }, () => put(0, 0));
  }, []);
  return (
    <div ref={base} aria-hidden className="sw-stick">
      <svg viewBox="0 0 128 128"><circle cx="64" cy="64" r="62" /><path d="M64 6 V14 M64 114 V122 M6 64 H14 M114 64 H122" /></svg>
      <div ref={knob} className="sw-knob" />
    </div>
  );
}

function Jump() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    return hold(el, () => { input.jump = true; el.dataset.down = ''; }, () => { input.jump = false; delete el.dataset.down; });
  }, []);
  return <div ref={ref} aria-hidden className="sw-jump"><svg viewBox="0 0 24 24"><path d="M5 13 L12 6 L19 13 M5 19 H19" /></svg>Jump</div>;
}
