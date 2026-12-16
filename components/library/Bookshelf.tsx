'use client';
import { motion } from 'framer-motion';
import { channels, shelves, type Channel } from '@/content/library';

function Book({ c, i }: { c: Channel; i: number }) {
  const h = 230 + ((i * 37) % 60);
  const w = 56 + ((i * 13) % 22);
  return (
    <motion.a
      href={c.url}
      aria-label={`${c.name} on YouTube: ${c.why}`}
      className="group relative flex shrink-0 flex-col items-center justify-between py-4 text-paper shadow-[inset_-6px_0_10px_rgba(0,0,0,0.25),inset_4px_0_6px_rgba(255,255,255,0.12)]"
      style={{ height: h, width: w, background: `linear-gradient(90deg, ${c.spine}, ${c.spine}dd 40%, ${c.spine})`, borderRadius: '3px 3px 1px 1px' }}
      initial={{ y: 40, opacity: 0 }}
      whileInView={{ y: 0, opacity: 1 }}
      viewport={{ once: true }}
      transition={{ delay: i * 0.05, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -22, rotate: -2 }}
    >
      <span aria-hidden className="h-px w-3/4 bg-[#e9c77b]/70" />
      <span className="font-display text-lg font-semibold tracking-wide [writing-mode:vertical-rl] rotate-180">{c.name}</span>
      <span aria-hidden className="font-display text-xs text-[#e9c77b]">▶</span>
      <span className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-3 w-60 -translate-x-1/2 border border-ink/20 bg-paper p-4 text-left text-ink opacity-0 shadow-xl transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
        <span className="block font-display text-xl font-semibold">{c.name}</span>
        <span className="block font-mono text-xs text-ink-faint">{c.handle}</span>
        <span className="mt-2 block text-sm text-ink-soft">{c.why}</span>
      </span>
    </motion.a>
  );
}

export default function Bookshelf() {
  return (
    <div className="space-y-20">
      {(Object.keys(shelves) as Channel['shelf'][]).map((k) => {
        const list = channels.filter((c) => c.shelf === k);
        return (
          <section key={k} aria-labelledby={`shelf-${k}`}>
            <div className="mb-6 flex flex-wrap items-baseline gap-4">
              <h2 id={`shelf-${k}`} className="font-display text-3xl font-semibold">{shelves[k].title}</h2>
              <p className="font-hand text-xl text-ink-soft">{shelves[k].note}</p>
            </div>
            <div className="relative px-4 pt-24">
              <div className="flex items-end gap-1.5 overflow-x-auto pb-0 md:overflow-visible">
                {list.map((c, i) => <Book key={c.url} c={c} i={i + k.length} />)}
                <span aria-hidden className="ml-3 h-40 w-10 rotate-[8deg] origin-bottom-left bg-[#8a6a3a] shadow-[inset_-4px_0_8px_rgba(0,0,0,0.25)]" />
              </div>
              <div aria-hidden className="h-4 bg-gradient-to-b from-[#7a5a30] to-[#4e3818] shadow-[0_10px_20px_-8px_rgba(59,42,26,0.6)]" />
            </div>
            <ul className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2 md:hidden">
              {list.map((c) => (
                <li key={c.url}>
                  <a href={c.url} className="ink-link font-display text-lg">{c.name}</a>
                  <p className="text-sm text-ink-soft">{c.why}</p>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
