import type { Metadata } from 'next';
import PageHead from '@/components/ui/PageHead';
import ExploreMap, { type District } from '@/components/map/ExploreMap';
import { site } from '@/content/site';

export const metadata: Metadata = { title: 'Explore', description: 'A map of the codex: research, workshop, library, life and more.' };

const districts: District[] = [
  { href: '/', name: 'The Story', latin: 'Historia', note: 'The whole journey in one scroll: origins, research, engines, the startup, victories and the road ahead.' },
  { href: '/research/', name: 'Research', latin: 'Studium', note: 'Reasoning models, interpretability, weight-space programming, world models and multimodal embeddings.' },
  { href: '/workshop/', name: 'Workshop', latin: 'Officina', note: 'Every public repo, searchable and sorted by what’s newest. TPU systems, agents, security, side projects.' },
  { href: site.links.dimensional, name: 'Observatory', latin: 'Specula', note: 'Dimensional Dynamics: does the passage of time stretch empty space? Six interactive physics experiments.', external: true },
  { href: '/library/', name: 'Library', latin: 'Bibliotheca', note: 'The YouTube channels I learn from, and the papers and books on my desk.' },
  { href: site.links.kwtfsBlog, name: 'Scriptorium', latin: 'Scriptorium', note: 'Long-form research write-ups: knowing when to think fast or slow, and batched steering on TPU.', external: true },
  { href: '/life/', name: 'Life', latin: 'Vita', note: 'Podiums, posters, friends from Lagos to Nyanga, braai days and mountain views.' },
  { href: '/now/', name: 'Now', latin: 'Hodie', note: 'What I’m working on this month.' },
];

export default function Explore() {
  return (
    <>
      <PageHead roman="II" kicker="Explore" title={<>A map of the <em className="text-chalk">codex</em>.</>} />
      <section className="mx-auto max-w-6xl px-6 pb-24 md:px-10">
        <ExploreMap districts={districts} />
      </section>
    </>
  );
}
