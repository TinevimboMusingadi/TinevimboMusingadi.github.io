import type { Metadata } from 'next';
import PageHead from '@/components/ui/PageHead';
import Bookshelf from '@/components/library/Bookshelf';
import Reveal from '@/components/motion/Reveal';
import { readingDesk } from '@/content/library';

export const metadata: Metadata = { title: 'Library', description: 'The YouTube channels I learn from, and the papers and books on my desk.' };

export default function Library() {
  return (
    <>
      <PageHead roman="V" kicker="Bibliotheca" title={<>The voices I <em className="text-chalk">learn</em> from.</>}>
        Most of my education happened in this library: late nights, a slow connection, and people explaining hard ideas well. Pull a book off the shelf to open the channel.
      </PageHead>
      <section className="mx-auto max-w-6xl px-6 pb-24 md:px-10">
        <Bookshelf />
      </section>
      <section className="mx-auto max-w-6xl px-6 pb-24 md:px-10">
        <h2 className="font-display text-3xl font-semibold">On the reading desk</h2>
        <ul className="mt-8 grid gap-6 md:grid-cols-3">
          {readingDesk.map((r, i) => (
            <Reveal as="li" key={r.href} delay={i * 0.08}>
              <a href={r.href} className="leaf group block h-full p-6">
                <p className="smallcaps text-xs text-ink-faint">{r.by}</p>
                <h3 className="mt-2 font-display text-2xl font-semibold leading-tight group-hover:text-chalk">{r.title}</h3>
                <p className="mt-3 font-hand text-lg text-chalk">{r.note}</p>
              </a>
            </Reveal>
          ))}
        </ul>
      </section>
    </>
  );
}
