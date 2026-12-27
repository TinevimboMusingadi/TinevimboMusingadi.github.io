'use client';
import { useState } from 'react';
import { timeline, markerLabel, type Thread } from '@/content/timeline';
import { fmtMonth } from './ProjectCard';
import Photo from '@/components/ui/Photo';

const threads: { key: Thread | 'all'; label: string }[] = [
  { key: 'all', label: 'Everything' }, { key: 'research', label: 'Research' }, { key: 'engineering', label: 'Engineering' }, { key: 'stage', label: 'Events and prizes' },
];
const FIRST = 7;

/** Newest first. Shows the latest few until asked for the rest. */
export default function Timeline() {
  const [thread, setThread] = useState<Thread | 'all'>('all'), [all, setAll] = useState(false);
  const items = timeline.filter((e) => thread === 'all' || e.thread === thread).reverse();
  return (
    <div>
      <div role="group" aria-label="Filter the timeline" className="mb-6 flex flex-wrap gap-2">
        {threads.map((t) => <button key={t.key} aria-pressed={thread === t.key} onClick={() => setThread(t.key)} className="chip">{t.label}</button>)}
      </div>
      <ol>
        {(all ? items : items.slice(0, FIRST)).map((e) => (
          <li key={e.date + e.title} className="grid gap-2 border-t border-paper-3 py-5 md:grid-cols-[9rem_1fr_8rem] md:gap-6">
            <p className="text-sm text-ink-faint md:pt-0.5">{e.approx && 'About '}{fmtMonth(e.date)}</p>
            <div>
              <h3 className="font-semibold">{e.href ? <a href={e.href} className="hover:text-accent">{e.title}</a> : e.title}</h3>
              <p className="mt-1 text-ink-soft">{e.note}</p>
              <p className="mt-1 text-sm text-ink-faint">{markerLabel[e.marker]}{e.with && `, with ${e.with}`}</p>
            </div>
            {e.photo && <Photo name={e.photo} alt="" className="h-20 w-32" />}
          </li>
        ))}
      </ol>
      {!all && items.length > FIRST && <button onClick={() => setAll(true)} className="btn mt-4">Show all {items.length}</button>}
    </div>
  );
}
