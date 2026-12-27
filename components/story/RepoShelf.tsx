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
  const [all, setAll] = useState(false);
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

  const shown = all || q || tag !== 'All' ? list : list.slice(0, 12);

  return (
    <div>
      <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-center">
        <label className="flex-1">
          <span className="sr-only">Search repositories</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search repositories, such as tpu, agent or steering"
            className="h-11 w-full rounded-lg border border-[#d1d5db] bg-paper px-4 placeholder:text-ink-faint focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20" />
        </label>
        <label className="flex items-center gap-2 text-sm text-ink-soft">
          <input type="checkbox" checked={showForks} onChange={(e) => setShowForks(e.target.checked)} className="h-4 w-4 accent-[#1d4ed8]" /> Include forks
        </label>
      </div>
      <div role="group" aria-label="Filter by topic" className="mb-5 flex flex-wrap gap-2">
        {['All', ...tags.map(([t]) => t)].map((t) => <button key={t} onClick={() => setTag(t)} aria-pressed={tag === t} className="chip">{t}</button>)}
      </div>
      <p role="status" className="mb-3 text-sm text-ink-faint">{list.length} {list.length === 1 ? 'repository' : 'repositories'}</p>
      <ul className="border-b border-paper-3">
        {shown.map((r) => {
          const fresh = now - new Date(r.pushedAt).getTime() < 1000 * 60 * 60 * 24 * 14;
          return (
            <li key={r.name} className="grid gap-1 border-t border-paper-3 py-4 md:grid-cols-[1fr_auto] md:gap-8">
              <div className="min-w-0">
                <a href={r.url} className="font-medium break-words hover:text-accent">{r.name}</a>
                {fresh && <span className="ml-2 rounded bg-[#e8eeff] px-1.5 py-0.5 text-xs font-medium text-accent">New</span>}
                {r.fork && <span className="ml-2 text-xs text-ink-faint">Fork</span>}
                {r.description && <p className="mt-0.5 line-clamp-2 text-[0.95rem] text-ink-soft">{r.description}</p>}
              </div>
              <p className="flex gap-4 text-sm text-ink-faint md:justify-end">
                {r.language && <span>{r.language}</span>}
                {r.stars > 0 && <span>★ {r.stars}</span>}
                <span>{new Date(r.pushedAt).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}</span>
              </p>
            </li>
          );
        })}
      </ul>
      {shown.length < list.length && <button onClick={() => setAll(true)} className="btn mt-6">Show all {list.length}</button>}
    </div>
  );
}
