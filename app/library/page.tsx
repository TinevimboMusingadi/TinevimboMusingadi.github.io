import type { Metadata } from 'next';
import PageHead from '@/components/ui/PageHead';
import Bookshelf from '@/components/library/Bookshelf';
import { readingDesk } from '@/content/library';

export const metadata: Metadata = { title: 'Library', description: 'The YouTube channels I learn from, and the papers and books on my desk.' };

export default function Library() {
  return (
    <>
      <PageHead title="Library">Much of my education came from people who explain hard ideas well. These are the ones I go back to.</PageHead>
      <section className="mx-auto max-w-5xl px-6"><h2 className="mb-6 text-2xl font-semibold">Channels</h2><Bookshelf /></section>
      <section className="mx-auto max-w-5xl px-6 pt-16">
        <h2 className="mb-6 text-2xl font-semibold">Papers and books</h2>
        <ul className="border-b border-paper-3">
          {readingDesk.map((r) => (
            <li key={r.href} className="border-t border-paper-3 py-4">
              <a href={r.href} className="font-medium hover:text-accent">{r.title}</a>
              <p className="text-sm text-ink-faint">{r.by.replace(' · ', ', ')}</p>
              <p className="mt-1 text-ink-soft">{r.note}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
