'use client';
import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import ProjectCard from './ProjectCard';
import { themeLabels, type Project, type Theme } from '@/content/projects';

export default function ProjectGrid({ items, stars = {} }: { items: Project[]; stars?: Record<string, number> }) {
  const themes = useMemo(() => Array.from(new Set(items.flatMap((p) => p.themes))) as Theme[], [items]);
  const [t, setT] = useState<Theme | 'all'>('all');
  const shown = items.filter((p) => t === 'all' || p.themes.includes(t)).sort((a, b) => b.when.localeCompare(a.when));
  return (
    <div>
      <div role="tablist" aria-label="Filter by theme" className="mb-10 flex flex-wrap gap-2">
        {(['all', ...themes] as const).map((k) => (
          <button
            key={k}
            role="tab"
            aria-selected={t === k}
            onClick={() => setT(k)}
            className={`border px-4 py-1.5 text-sm transition-colors ${t === k ? 'border-ink bg-ink text-paper' : 'border-ink/25 hover:border-chalk hover:text-chalk'}`}
          >
            {k === 'all' ? 'All' : themeLabels[k]}
          </button>
        ))}
      </div>
      <motion.ul layout className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {shown.map((p, i) => (
            <motion.li key={p.slug} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.45 }}>
              <ProjectCard p={p} index={i} stars={p.repo ? stars[p.repo.toLowerCase()] : undefined} />
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
    </div>
  );
}
