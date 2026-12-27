'use client';
import { useMemo, useState } from 'react';
import ProjectCard from './ProjectCard';
import { themeLabels, type Project, type Theme } from '@/content/projects';

export default function ProjectGrid({ items, stars = {} }: { items: Project[]; stars?: Record<string, number> }) {
  const themes = useMemo(() => Array.from(new Set(items.flatMap((p) => p.themes))) as Theme[], [items]);
  const [t, setT] = useState<Theme | 'all'>('all');
  const shown = items.filter((p) => t === 'all' || p.themes.includes(t)).sort((a, b) => b.when.localeCompare(a.when));
  return (
    <div>
      <div role="group" aria-label="Filter by theme" className="mb-10 flex flex-wrap gap-2">
        {(['all', ...themes] as const).map((k) => <button key={k} aria-pressed={t === k} onClick={() => setT(k)} className="chip">{k === 'all' ? 'All' : themeLabels[k]}</button>)}
      </div>
      <ul className="grid gap-x-12 gap-y-10 md:grid-cols-2">
        {shown.map((p) => <li key={p.slug} className="border-t border-paper-3 pt-6"><ProjectCard p={p} stars={p.repo ? stars[p.repo.toLowerCase()] : undefined} /></li>)}
      </ul>
    </div>
  );
}
