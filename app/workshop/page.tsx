import type { Metadata } from 'next';
import PageHead from '@/components/ui/PageHead';
import ProjectGrid from '@/components/story/ProjectGrid';
import RepoShelf from '@/components/story/RepoShelf';
import { projects } from '@/content/projects';
import gh from '@/content/github.json';

export const metadata: Metadata = { title: 'Workshop', description: 'Every public repository, plus the curated inventions: TPU systems, agents, products, security and side projects.' };

export default function Workshop() {
  const stars = Object.fromEntries(gh.repos.map((r) => [r.name.toLowerCase(), r.stars]));
  const updated = gh.fetchedAt ? new Date(gh.fetchedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : null;
  return (
    <>
      <PageHead roman="IV" kicker="The workshop" title={<>Inventions, machines and <em className="text-chalk">everything in between</em>.</>}>
        The curated inventions first, then the whole shelf: every public repository, newest first. Search it, filter it, open anything.
      </PageHead>
      <section className="mx-auto max-w-6xl px-6 md:px-10">
        <h2 className="smallcaps mb-6 text-sm text-ink-soft">Inventions</h2>
        <ProjectGrid items={projects} stars={stars} />
      </section>
      <section className="mx-auto max-w-6xl px-6 py-24 md:px-10">
        <div className="mb-8 flex flex-wrap items-baseline justify-between gap-4">
          <h2 className="font-display text-4xl font-semibold">The whole shelf</h2>
          {updated && <p className="font-hand text-lg text-ink-faint">catalogued from GitHub on {updated}</p>}
        </div>
        <RepoShelf repos={gh.repos} fetchedAt={gh.fetchedAt} />
      </section>
    </>
  );
}
