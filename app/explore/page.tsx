import type { Metadata } from 'next';
import Link from 'next/link';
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
        <Link href="/palazzo/" className="leaf group mt-20 block p-8 md:p-12">
          <p className="font-hand text-2xl text-chalk">Il Colosseo</p>
          <p className="mt-1 font-display text-4xl font-semibold leading-tight md:text-5xl">Or walk through it in 3D.</p>
          <p className="mt-4 max-w-2xl text-lg text-ink-soft">A Renaissance colosseum with seven doors. Open them to see the machines, prizes, books and photographs behind this codex, with museum art on the walls and music in the arches.</p>
          <span className="mt-6 inline-block font-hand text-2xl text-chalk">open the gate →</span>
        </Link>
        <Link href="/space/" className="group mt-8 block bg-[#05060f] p-8 text-[#dff4ff] md:p-12">
          <p className="text-lg text-[#ff9a68]">Nyenyedzi, “star” in Shona</p>
          <p className="mt-1 font-display text-4xl font-semibold leading-tight md:text-5xl">Or crash-land on another planet.</p>
          <p className="mt-4 max-w-2xl text-lg text-[#b9cbe0]">A starship is down under a black hole and a ringed giant. Walk out in low gravity, throw things, launch probes into orbit, and find the seven lights that hold my work.</p>
          <span className="mt-6 inline-block text-lg text-[#58e1ff]">begin the descent →</span>
        </Link>
      </section>
    </>
  );
}
