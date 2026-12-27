import type { Metadata } from 'next';
import PageHead from '@/components/ui/PageHead';
import ProjectGrid from '@/components/story/ProjectGrid';
import RepoShelf from '@/components/story/RepoShelf';
import { projects } from '@/content/projects';
import gh from '@/content/github.json';

export const metadata: Metadata = { title: 'Projects', description: 'TPU systems, agents, products, security and side projects, plus every public repository.' };

export default function Workshop() {
  const stars = Object.fromEntries(gh.repos.map((r) => [r.name.toLowerCase(), r.stars]));
  const updated = gh.fetchedAt ? new Date(gh.fetchedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : null;
  return (
    <>
      <PageHead title="Projects">The work I’d show you first, then every public repository on my GitHub.</PageHead>
      <section className="mx-auto max-w-5xl px-6"><ProjectGrid items={projects} stars={stars} /></section>
      <section className="mx-auto max-w-5xl px-6 pt-20">
        <h2 className="text-2xl font-semibold">All repositories</h2>
        {updated && <p className="mb-6 mt-1 text-sm text-ink-faint">From GitHub, updated {updated}</p>}
        <RepoShelf repos={gh.repos} fetchedAt={gh.fetchedAt} />
      </section>
    </>
  );
}
