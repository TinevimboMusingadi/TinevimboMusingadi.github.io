import type { Metadata } from 'next';
import PageHead from '@/components/ui/PageHead';
import ProjectGrid from '@/components/story/ProjectGrid';
import { projects } from '@/content/projects';
import { site } from '@/content/site';

export const metadata: Metadata = {
  title: 'Research',
  description: 'Reasoning models, adaptive compute, interpretability, weight-space programming, AI safety, steering, world models, multimodal embeddings and physics.',
};

const writeups = [
  { title: 'Knowing When to Think Fast or Slow at Test Time', href: site.links.kwtfsBlog, note: 'Qwen3-4B learns when to decide, answer or reason. GRPO with a regret reward.' },
  { title: 'Batched Steering on TPU, in eight parts', href: site.links.steeringBlog, note: 'Hundreds of steering experiments per forward pass, plus a TorchTPU and GPU benchmark.' },
  { title: 'Interpretability Tools for Weight-Space Programming', href: site.links.interpBlog, note: 'Do they help an AI agent edit a model’s weights? A series in progress.' },
  { title: 'Can Qwen Keep Track of x?', href: site.links.worldModel, note: 'A small model learns single steps almost perfectly, then loses the thread across several.' },
  { title: 'Compaction Index', href: site.links.agentMemory, note: 'Memory for coding agents: summarise the prompt, but keep everything searchable.' },
  { title: 'Future Compute as Currency', href: site.links.computeCurrency, note: 'AI agents trade with hours of future inference instead of dollars.' },
  { title: 'AfriVish-Bench', href: site.links.afrivish, note: 'A proposed benchmark for detecting AI voice scams aimed at mobile money in Africa.' },
  { title: 'Dimensional Dynamics', href: site.links.dimensional, note: 'Does time stretch space? Explore 48 journal entries, including six interactive experiments.' },
];

const questions = [
  'Can a model know, before it starts, how hard a question is for it?',
  'Do interpretability tools give agents real leverage over weights, or only nicer logs?',
  'What is the smallest model that simulates computation rather than memorising it?',
  'Can preference be a geometry rather than a judge?',
];

export default function Research() {
  return (
    <>
      <PageHead title="Research">I start from questions, not leaderboards. The experiments and proposals here are my own, and many of the experiments run on TPUs I set up myself.</PageHead>
      <section className="mx-auto max-w-5xl px-6">
        <h2 className="mb-6 text-2xl font-semibold">Write-ups</h2>
        <ul className="grid gap-10 md:grid-cols-3">
          {writeups.map((w) => (
            <li key={w.href} className="border-t-2 border-accent pt-4">
              <h3 className="text-lg font-semibold leading-snug"><a href={w.href} className="hover:text-accent">{w.title}</a></h3>
              <p className="mt-2 text-ink-soft">{w.note}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="mx-auto max-w-5xl px-6 pt-20">
        <h2 className="mb-6 text-2xl font-semibold">Experiments</h2>
        <ProjectGrid items={projects.filter((p) => p.kind !== 'engineering')} />
      </section>
      <section className="mx-auto max-w-5xl px-6 pt-20">
        <h2 className="text-2xl font-semibold">Questions I keep coming back to</h2>
        <ul className="mt-5 max-w-3xl space-y-3 text-lg text-ink-soft">{questions.map((q) => <li key={q}>{q}</li>)}</ul>
      </section>
    </>
  );
}
