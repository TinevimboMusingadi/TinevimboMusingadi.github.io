'use client';
import { useMemo, useState } from 'react';

export interface Repo {
  name: string; description: string; language: string; stars: number; fork: boolean; pushedAt: string; url: string; homepage: string;
}

const tags: [string, RegExp][] = [
  ['Reasoning', /reason|think|cot|mode|kwtfs|grpo|rl_|world-model/i],
  ['Interpretability', /interp|neuron|steer|probe|sae/i],
  ['TPU & inference', /tpu|vllm|decod|ssd|inference|maxtext|deepspeed|cluster/i],
  ['Agents', /agent|harness|codex|claude|fix|computer-use|video|memory/i],
  ['Multimodal', /vlm|image|vision|omni|embed|search|audio|speech/i],
  ['Security', /crypt|secur|vish|bank|chat|spoof/i],
  ['Hackathons', /hack|indaba|zindi|gci|eco|meme|bassoon/i],
];

function tagOf(r: Repo) {
  const s = `${r.name} ${r.description}`;
  return tags.filter(([, re]) => re.test(s)).map(([t]) => t);
}

export default function RepoShelf({ repos, fetchedAt }: { repos: Repo[]; fetchedAt: string | null }) {
  const [q, setQ] = useState('');
  const [tag, setTag] = useState('All');
  const [showForks, setShowForks] = useState(false);
  const now = fetchedAt ? new Date(fetchedAt).getTime() : Date.now();

  const list = useMemo(
    () =>
      repos
        .filter((r) => showForks || !r.fork)
        .filter((r) => tag === 'All' || tagOf(r).includes(tag))
        .filter((r) => !q || `${r.name} ${r.description} ${r.language}`.toLowerCase().includes(q.toLowerCase()))
        .sort((a, b) => b.pushedAt.localeCompare(a.pushedAt)),
    [repos, q, tag, showForks],
  );

  return (
    <div>
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search repositories</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search the shelf: tpu, agent, steering…"
            className="w-full border-b border-ink/30 bg-transparent py-2 pl-7 font-display text-xl italic placeholder:text-ink-faint focus:border-chalk focus:outline-none"
          />
          <span aria-hidden className="absolute left-0 top-2.5 text-ink-faint">⌕</span>
        </label>
        <label className="flex items-center gap-2 text-sm text-ink-soft">
          <input type="checkbox" checked={showForks} onChange={(e) => setShowForks(e.target.checked)} className="accent-[#b5432a]" />
          include forks
        </label>
      </div>
      <div className="mb-8 flex flex-wrap gap-2">
        {['All', ...tags.map(([t]) => t)].map((t) => (
          <button key={t} onClick={() => setTag(t)} aria-pressed={tag === t} className={`border px-3 py-1 text-sm ${tag === t ? 'border-ink bg-ink text-paper' : 'border-ink/25 hover:border-chalk hover:text-chalk'}`}>
            {t}
          </button>
        ))}
      </div>
      <p className="mb-4 font-hand text-lg text-ink-faint">{list.length} volumes on this shelf</p>
      <ul className="divide-y divide-ink/10 border-y border-ink/15">
        {list.map((r) => {
          const fresh = now - new Date(r.pushedAt).getTime() < 1000 * 60 * 60 * 24 * 14;
          return (
            <li key={r.name} className="group relative grid gap-1 py-4 transition-colors hover:bg-paper-2/50 md:grid-cols-[1fr_auto] md:gap-6 md:px-3">
              <div>
                <a href={r.url} className="font-display text-xl font-semibold after:absolute after:inset-0 group-hover:text-chalk">
                  {r.name}
                </a>
                {fresh && <span className="ml-3 -rotate-2 inline-block border border-chalk px-1.5 font-hand text-sm text-chalk">latest</span>}
                {r.fork && <span className="ml-2 smallcaps text-xs text-ink-faint">fork</span>}
                {r.description && <p className="mt-0.5 line-clamp-2 text-[0.95rem] text-ink-soft">{r.description}</p>}
              </div>
              <div className="flex items-center gap-4 font-mono text-xs text-ink-faint md:justify-end">
                {r.language && <span>{r.language}</span>}
                {r.stars > 0 && <span>★ {r.stars}</span>}
                <span>{new Date(r.pushedAt).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
