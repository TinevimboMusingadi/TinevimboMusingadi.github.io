import type { Metadata } from 'next';
import PageHead from '@/components/ui/PageHead';
import ProjectGrid from '@/components/story/ProjectGrid';
import Reveal from '@/components/motion/Reveal';
import InkSketch from '@/components/ink/InkSketch';
import { projects } from '@/content/projects';
import { site } from '@/content/site';

export const metadata: Metadata = {
  title: 'Research',
  description: 'Reasoning models, adaptive compute, interpretability, weight-space programming, steering, world models, multimodal embeddings and physics.',
};

const writeups = [
  { title: 'Knowing When to Think Fast or Slow at Test Time', href: site.links.kwtfsBlog, note: 'Qwen3-4B learns when to decide, answer or reason. GRPO with a regret reward.', sketch: 'scales' as const },
  { title: 'Batched Steering on TPU (8 parts)', href: site.links.steeringBlog, note: 'Hundreds of steering experiments per forward pass, plus a TorchTPU-vs-GPU benchmark.', sketch: 'gears' as const },
  { title: 'Dimensional Dynamics', href: site.links.dimensional, note: 'Does time stretch space? Six experiments with real cosmological data.', sketch: 'orbit' as const },
];

const questions = [
  'Can a model know, before it starts, how hard a question is for it?',
  'Do interpretability tools give agents real leverage over weights, or only nicer logs?',
  'What is the smallest model that simulates computation rather than memorising it?',
  'Can preference be a geometry rather than a judge?',
];

export default function Research() {
  const items = projects.filter((p) => p.kind !== 'engineering');
  return (
    <>
      <PageHead roman="III" kicker="Research codex" title={<>Studies in how models <em className="text-chalk">think</em>.</>}>
        I start from questions, not leaderboards. Every entry below is an experiment I designed and ran, most of them on TPUs I set up myself.
      </PageHead>

      <section className="mx-auto max-w-6xl px-6 md:px-10">
        <h2 className="smallcaps mb-6 text-sm text-ink-soft">Write-ups</h2>
        <ul className="grid gap-6 md:grid-cols-3">
          {writeups.map((w, i) => (
            <Reveal as="li" key={w.href} delay={i * 0.08}>
              <a href={w.href} className="leaf group block h-full p-6">
                <InkSketch id={w.sketch} className="mb-3 h-24 w-full" />
                <h3 className="font-display text-2xl font-semibold leading-tight group-hover:text-chalk">{w.title}</h3>
                <p className="mt-2 text-ink-soft">{w.note}</p>
                <span className="mt-4 inline-block font-hand text-lg text-chalk">read →</span>
              </a>
            </Reveal>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-24 md:px-10">
        <h2 className="smallcaps mb-6 text-sm text-ink-soft">Experiments</h2>
        <ProjectGrid items={items} />
      </section>

      <section className="mx-auto max-w-4xl px-6 pb-24 md:px-10">
        <Reveal className="leaf p-10">
          <p className="font-hand text-2xl text-chalk">Quaestiones apertae</p>
          <h2 className="font-display text-4xl font-semibold">Open questions I keep coming back to</h2>
          <ol className="mt-6 list-[lower-roman] space-y-3 pl-6 text-lg">
            {questions.map((q) => <li key={q}>{q}</li>)}
          </ol>
        </Reveal>
      </section>
    </>
  );
}
