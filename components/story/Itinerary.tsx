'use client';
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { roadmap } from '@/content/story';

/** The roadmap drawn as a route on an old map, inked as you scroll. */
export default function Itinerary() {
  const path = useRef<SVGPathElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!path.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const len = path.current.getTotalLength();
    path.current.style.strokeDasharray = `${len}`;
    const ctx = gsap.context(() => {
      gsap.fromTo(path.current, { strokeDashoffset: len }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: wrap.current, start: 'top 75%', end: 'bottom 60%', scrub: 0.6 } });
      gsap.from('.stop', { opacity: 0, y: 20, stagger: 0.18, scrollTrigger: { trigger: wrap.current, start: 'top 70%', end: 'bottom 70%', scrub: 0.6 } });
    }, wrap);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={wrap} className="relative">
      <svg viewBox="0 0 1000 220" className="absolute inset-x-0 top-8 hidden h-40 w-full md:block" preserveAspectRatio="none" aria-hidden>
        <path ref={path} d="M20 120 C 140 20, 240 200, 360 110 S 560 30, 640 120 S 860 200, 980 80" className="ink-stroke ink-chalk" style={{ strokeWidth: 2, strokeDasharray: '1 0' }} />
        <path d="M20 128 C 140 28, 240 208, 360 118 S 560 38, 640 128 S 860 208, 980 88" className="ink-stroke ink-faint" style={{ strokeDasharray: '3 6' }} />
      </svg>
      <ol className="relative grid gap-8 md:grid-cols-5 md:gap-4 md:pt-56">
        {roadmap.map((r, i) => (
          <li key={r.title} className="stop relative border-l border-ink/20 pl-5 md:border-l-0 md:pl-0">
            <span className="font-display text-4xl italic text-chalk">{['i', 'ii', 'iii', 'iv', 'v'][i]}</span>
            <p className="smallcaps mt-1 text-xs text-ink-soft">{r.stop}</p>
            <h3 className="mt-1 font-display text-xl font-semibold leading-tight">{r.title}</h3>
            <p className="mt-2 text-[0.95rem] text-ink-soft">{r.note}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
