'use client';
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const pairs = [
  { q: 'When should a model think, and when should it just answer?', m: 'Trained it with GRPO on TPUs: same accuracy, about 30% fewer tokens.' },
  { q: 'What is actually happening inside the model?', m: 'Batched steering: hundreds of interventions in one forward pass on one TPU chip.' },
  { q: 'A new decoding paper lands at ICLR 2026.', m: 'Reimplemented in JAX on TPUs for Gemma and Qwen within weeks.' },
  { q: 'Why don’t people trust AI with their numbers?', m: 'Keeper: maths in a sandbox, every figure traced to its source.' },
];

export default function TwoHands() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!root.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.pair').forEach((row) => {
        const line = row.querySelector<SVGPathElement>('path');
        const tl = gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 80%', end: 'top 45%', scrub: 0.6 } });
        tl.from(row.querySelector('.q'), { x: -40, opacity: 0, duration: 1 });
        if (line) {
          const len = line.getTotalLength();
          line.style.strokeDasharray = `${len}`;
          tl.fromTo(line, { strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1 }, '<0.3');
        }
        tl.from(row.querySelector('.m'), { x: 40, opacity: 0, duration: 1 }, '<0.5');
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={root} className="relative">
      <div className="mb-8 hidden grid-cols-[1fr_120px_1fr] items-end md:grid">
        <p className="font-display text-3xl italic text-lapis">the left hand asks…</p>
        <span />
        <p className="text-right font-display text-3xl italic text-chalk">…the right hand builds</p>
      </div>
      <div className="relative overflow-hidden border border-ink/15 bg-paper-2/40 shadow-[inset_0_0_80px_rgba(120,84,40,0.12)]">
        <span aria-hidden className="absolute inset-y-0 left-1/2 hidden w-8 -translate-x-1/2 bg-gradient-to-r from-transparent via-ink/10 to-transparent md:block" />
        <ul>
          {pairs.map((p, i) => (
            <li key={i} className="pair grid items-center gap-3 border-b border-ink/10 px-6 py-8 last:border-0 md:grid-cols-[1fr_120px_1fr] md:gap-0 md:px-10">
              <p className="q font-display text-2xl leading-snug text-lapis md:pr-6">
                <span className="mr-2 font-hand text-lg text-ink-faint md:hidden">asks:</span>
                {p.q}
              </p>
              <svg viewBox="0 0 120 40" className="hidden h-10 w-full md:block" aria-hidden>
                <path d="M4 20 C 40 4, 80 36, 112 20 M104 14 L112 20 L104 26" className="ink-stroke ink-chalk" />
              </svg>
              <p className="m text-lg text-ink md:pl-6 md:text-right">
                <span className="mr-2 font-hand text-lg text-ink-faint md:hidden">builds:</span>
                {p.m}
              </p>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-8 text-center font-hand text-xl text-ink-soft">
        Most people choose a side. I write on both pages, and the ideas flow from one to the other.
      </p>
    </div>
  );
}
