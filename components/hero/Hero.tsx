'use client';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import Link from 'next/link';
import MarginNote from '@/components/ink/MarginNote';

const VitruvianNet = dynamic(() => import('./VitruvianNet'), { ssr: false });

function StaticVitruvian() {
  return (
    <svg viewBox="-130 -130 260 260" className="h-full w-full" aria-hidden>
      <circle className="ink-stroke" r="112" cy="-6" />
      <rect className="ink-stroke" x="-98" y="-98" width="196" height="196" />
      <circle className="ink-stroke" cx="0" cy="-74" r="13" />
      <path className="ink-stroke" d="M0 -62 V10 M0 -48 H-92 M0 -48 H92 M0 -48 L-82 -86 M0 -48 L82 -86 M0 10 L-16 100 M0 10 L16 100 M0 10 L-60 86 M0 10 L60 86" />
    </svg>
  );
}

const words = ['Researcher.', 'Engineer.', 'Inventor.'];

export default function Hero() {
  const reduce = useReducedMotion();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = 'requestIdleCallback' in window ? (window as any).requestIdleCallback(() => setReady(true)) : setTimeout(() => setReady(true), 200);
    return () => ('cancelIdleCallback' in window ? (window as any).cancelIdleCallback(id) : clearTimeout(id));
  }, []);

  return (
    <section className="relative min-h-[100svh] overflow-hidden pt-24" aria-labelledby="hero-h">
      <div aria-hidden className="vitruvian-grid absolute inset-0 [mask-image:radial-gradient(70%_60%_at_65%_50%,black,transparent)]" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-6 px-6 md:min-h-[calc(100svh-6rem)] md:grid-cols-[1.05fr_1fr] md:px-10">
        <div className="relative z-10 pt-8 md:pt-0">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.5 }}
            className="smallcaps mb-6 text-sm text-ink-soft"
          >
            Folio I · Harare, Zimbabwe · MMXXVI
          </motion.p>
          <h1 id="hero-h" className="font-display text-[clamp(3.2rem,9vw,7.6rem)] font-light leading-[0.9] tracking-[-0.02em]">
            {['Tinevimbo', 'Musingadi'].map((w, i) => (
              <span key={w} className="block overflow-hidden pb-2">
                <motion.span
                  className={`block ${i === 1 ? 'italic text-chalk' : ''}`}
                  initial={reduce ? undefined : { y: '110%' }}
                  animate={{ y: '0%' }}
                  transition={{ duration: 1.2, delay: 0.55 + i * 0.15, ease: [0.22, 1, 0.36, 1] }}
                >
                  {w}
                </motion.span>
              </span>
            ))}
          </h1>
          <div className="mt-6 flex flex-wrap gap-x-4 font-display text-2xl italic text-ink-soft md:text-3xl">
            {words.map((w, i) => (
              <motion.span key={w} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 + i * 0.25, duration: 0.8 }}>
                {w}
              </motion.span>
            ))}
          </div>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 1.7 }}
            className="mt-8 max-w-xl text-lg text-ink md:text-xl"
          >
            I move between the lab and the workshop. Reasoning models, interpretability and TPU systems on one page; agents and
            products on the next. This notebook tells the whole story.
          </motion.p>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.1, duration: 1 }} className="mt-10 flex flex-wrap items-center gap-4">
            <a href="#origins" className="group inline-flex items-center gap-3 border border-ink bg-ink px-6 py-3 text-paper transition-colors hover:bg-chalk hover:border-chalk">
              Read the story
              <span className="transition-transform duration-500 group-hover:translate-y-1">↓</span>
            </a>
            <Link href="/explore/" className="group inline-flex items-center gap-3 border border-ink/40 px-6 py-3 transition-colors hover:border-chalk hover:text-chalk">
              Explore the map <span className="transition-transform duration-500 group-hover:translate-x-1">→</span>
            </Link>
            <Link href="/palazzo/" className="group inline-flex items-center gap-3 border border-chalk px-6 py-3 text-chalk transition-colors hover:bg-chalk hover:text-paper">
              Walk the Colosseo in 3D <span className="transition-transform duration-500 group-hover:translate-x-1">→</span>
            </Link>
            <Link href="/space/" className="group inline-flex items-center gap-3 border border-[#05060f] bg-[#05060f] px-6 py-3 text-[#dff4ff] transition-colors hover:bg-lapis">
              Crash-land on Nyenyedzi <span className="transition-transform duration-500 group-hover:translate-x-1">→</span>
            </Link>
          </motion.div>
          <motion.a
            href="#victories"
            initial={{ opacity: 0, rotate: -8, scale: 0.8 }}
            animate={{ opacity: 1, rotate: -4, scale: 1 }}
            transition={{ delay: 2.5, duration: 0.8, type: 'spring' }}
            className="mt-10 inline-flex items-center gap-3 border border-dashed border-chalk/60 px-4 py-2 font-hand text-xl text-chalk"
          >
            <span aria-hidden>✦</span> Econet E-Novate 2026 · 3rd place · US$3,000
          </motion.a>
        </div>
        <div className="relative aspect-square w-full md:aspect-auto md:h-[min(78svh,720px)]">
          {reduce || !ready ? <StaticVitruvian /> : <VitruvianNet />}
          <div className="pointer-events-none absolute bottom-4 right-0 hidden md:block">
            <MarginNote rotate={-5} className="text-2xl">the figure becomes the network: move your cursor through it</MarginNote>
          </div>
          <p className="pointer-events-none absolute left-0 top-6 hidden font-hand text-lg text-ink-faint md:block">
            <span className="mirror">homo ex machina</span>
          </p>
        </div>
      </div>
      <div aria-hidden className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-ink-faint md:flex">
        <span className="smallcaps text-xs">scroll</span>
        <motion.span animate={{ y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 2 }} className="h-10 w-px bg-ink/40" />
      </div>
    </section>
  );
}
