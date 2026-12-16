'use client';
import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { timeline, markerLabel, type Thread } from '@/content/timeline';
import Plate from '@/components/ink/Plate';

const threads: { key: Thread | 'all'; label: string }[] = [
  { key: 'all', label: 'Everything' },
  { key: 'research', label: 'Research' },
  { key: 'engineering', label: 'Engineering' },
  { key: 'stage', label: 'Stage & community' },
];

const markerGlyph: Record<string, string> = { win: '✦', poster: '▣', talk: '◐', collab: '⚭', ship: '⚙', paper: '✎', start: '◦' };

function fmt(d: string) {
  const [y, m, day] = d.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, day || 1);
  return day ? dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : dt.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
}

export default function LedgerOfDays() {
  const [thread, setThread] = useState<Thread | 'all'>('all');
  const items = useMemo(() => timeline.filter((e) => thread === 'all' || e.thread === thread), [thread]);

  return (
    <div>
      <div role="tablist" aria-label="Filter the timeline" className="mb-12 flex flex-wrap gap-2">
        {threads.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={thread === t.key}
            onClick={() => setThread(t.key)}
            className={`border px-4 py-1.5 text-sm transition-colors ${thread === t.key ? 'border-ink bg-ink text-paper' : 'border-ink/25 hover:border-chalk hover:text-chalk'}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <ol className="relative">
        <span aria-hidden className="absolute bottom-0 left-[7.5rem] top-0 hidden w-px bg-gradient-to-b from-transparent via-ink/30 to-transparent md:block" />
        <AnimatePresence initial={false}>
          {items.map((e) => (
            <motion.li
              key={e.date + e.title}
              layout
              initial={{ opacity: 0, x: -12 }}
              whileInView={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              viewport={{ once: true, margin: '-8% 0px' }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="relative grid gap-3 border-b border-ink/10 py-7 md:grid-cols-[7.5rem_1fr_auto] md:gap-10"
            >
              <div className="font-mono text-xs uppercase tracking-wider text-ink-soft md:pt-1.5 md:text-right">
                {fmt(e.date)}
                {e.approx && <span className="block font-hand text-sm normal-case tracking-normal text-ink-faint">approx.</span>}
              </div>
              <div className="relative md:pl-8">
                <span
                  aria-hidden
                  className={`absolute -left-[0.55rem] top-1 hidden h-4 w-4 place-items-center rounded-full border bg-paper text-[0.6rem] md:grid ${
                    e.marker === 'win' ? 'border-chalk text-chalk' : 'border-ink/40 text-ink-soft'
                  }`}
                >
                  {markerGlyph[e.marker]}
                </span>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className={`smallcaps ${e.thread === 'research' ? 'text-lapis' : e.thread === 'engineering' ? 'text-ink' : 'text-chalk'}`}>
                    {e.thread === 'stage' ? 'Stage' : e.thread}
                  </span>
                  <span className="text-ink-faint">·</span>
                  <span className="smallcaps text-ink-soft">{markerLabel[e.marker]}</span>
                  {e.with && <span className="font-hand text-base text-ink-faint">with {e.with}</span>}
                </div>
                <h3 className="mt-1 font-display text-2xl font-semibold leading-snug">
                  {e.href ? <a href={e.href} className="hover:text-chalk">{e.title}</a> : e.title}
                </h3>
                <p className="mt-1 max-w-2xl text-ink-soft">{e.note}</p>
              </div>
              {e.photo && <Plate name={e.photo} alt={e.title} className="h-28 w-40 md:h-28 md:w-44" />}
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>
    </div>
  );
}
