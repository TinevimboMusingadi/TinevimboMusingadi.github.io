'use client';
import { useEffect, useRef } from 'react';
import { sites } from '../world';
import { pose } from '../store';

const SPAN = 120; // degrees of horizon on the strip
const marks = [...sites.map((s) => ({ id: s.id as string, name: s.name, x: s.x, z: s.z, color: s.color })), { id: 'ship', name: 'The Ship', x: 0, z: 0, color: '#eaf4ff' }];
const ticks = Array.from({ length: 49 }, (_, i) => -60 + i * 10); // the strip repeats past 0 and 360 so it never runs out
const wrap = (d: number) => ((d % 360) + 540) % 360 - 180;
const deg = 180 / Math.PI;

/** Heading strip. -z is north on this planet: it is the way the ship came from. Everything moves through refs about 15 times a second. */
export default function Compass() {
  const strip = useRef<HTMLDivElement>(null), tape = useRef<HTMLDivElement>(null), name = useRef<HTMLParagraphElement>(null), pins = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => {
    const el = strip.current; if (!el) return;
    let w = el.clientWidth, last = 0, id = 0, shown = '', lastHead = 0;
    const was = marks.map(() => ({ x: 0, d: -1 }));
    const size = new ResizeObserver(() => { w = el.clientWidth; });
    size.observe(el);
    const draw = (t: number) => {
      id = requestAnimationFrame(draw);
      if (t - last < 64) return;
      last = t;
      const head = (((-pose.yaw * deg) % 360) + 360) % 360;
      if (tape.current) {
        tape.current.style.transition = Math.abs(head - lastHead) > 90 ? 'none' : ''; // crossing north: jump, don't sweep back round
        tape.current.style.transform = `translateX(${((-head / 480) * 100).toFixed(3)}%)`;
        lastHead = head;
      }
      let near = '', best = 11, color = '';
      marks.forEach((m, i) => {
        const pin = pins.current[i]; if (!pin) return;
        const dx = m.x - pose.x, dz = m.z - pose.z, rel = wrap(Math.atan2(dx, -dz) * deg - head), off = Math.abs(rel) > SPAN / 2;
        const x = (Math.max(-0.5, Math.min(0.5, rel / SPAN))) * w, d = Math.round(Math.hypot(dx, dz)), old = was[i];
        if (Math.abs(x - old.x) > 0.2) {
          pin.style.transition = Math.abs(x - old.x) > w / 3 ? 'none' : '';
          pin.style.transform = `translateX(${x.toFixed(1)}px)`;
          old.x = x;
        }
        if (pin.dataset.off !== String(off)) pin.dataset.off = String(off);
        if (d !== old.d) { old.d = d; pin.lastElementChild!.textContent = String(d); }
        if (Math.abs(rel) < best && d > 4) { best = Math.abs(rel); near = m.name; color = m.color; }
      });
      if (near !== shown && name.current) { shown = near; name.current.textContent = near; name.current.style.color = color; }
    };
    id = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(id); size.disconnect(); };
  }, []);
  return (
    <div className="sw-compass" aria-hidden>
      <div ref={strip} className="sw-strip">
        <div className="sw-tape-window">
          <div ref={tape} className="sw-tape">
            {ticks.map((d) => { const h = (d + 360) % 360; return <i key={d} data-major={h % 30 === 0 || undefined} style={{ left: `${((d + 60) / 480) * 100}%` }}>{h % 90 === 0 ? 'NESW'[h / 90] : h % 30 === 0 ? h : ''}</i>; })}
          </div>
        </div>
        {marks.map((m, i) => <div key={m.id} ref={(e) => { pins.current[i] = e; }} className="sw-pin" data-ship={m.id === 'ship' || undefined} style={{ color: m.color }}><b /><span /></div>)}
      </div>
      <p ref={name} className="sw-compass-name" />
    </div>
  );
}
