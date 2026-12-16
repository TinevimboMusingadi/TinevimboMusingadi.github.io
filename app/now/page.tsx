import type { Metadata } from 'next';
import PageHead from '@/components/ui/PageHead';
import Reveal from '@/components/motion/Reveal';
import MarginNote from '@/components/ink/MarginNote';
import { now } from '@/content/life';

export const metadata: Metadata = { title: 'Now', description: 'What Tinevimbo is working on this month.' };

export default function Now() {
  const date = new Date(now.updated).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <>
      <PageHead roman="VII" kicker="Hodie" title={<>On the desk <em className="text-chalk">right now</em>.</>}>
        <MarginNote rotate={-2} className="text-2xl">last updated {date}</MarginNote>
      </PageHead>
      <section className="mx-auto max-w-4xl px-6 pb-24 md:px-10">
        <ol className="space-y-6">
          {now.doing.map((d, i) => (
            <Reveal as="li" key={d.title} delay={i * 0.08} className="leaf relative p-7 pl-20">
              <span className="absolute left-7 top-6 font-display text-4xl italic text-chalk">{['i', 'ii', 'iii', 'iv', 'v'][i]}</span>
              <h2 className="font-display text-2xl font-semibold">{d.href ? <a href={d.href} className="hover:text-chalk">{d.title}</a> : d.title}</h2>
              <p className="mt-1 text-ink-soft">{d.note}</p>
            </Reveal>
          ))}
        </ol>
        <div className="mt-16 grid gap-10 md:grid-cols-2">
          <Reveal>
            <h2 className="smallcaps text-sm text-ink-soft">Learning</h2>
            <ul className="mt-3 space-y-1 font-display text-xl">{now.learning.map((l) => <li key={l}>— {l}</li>)}</ul>
          </Reveal>
          <Reveal delay={0.1}>
            <h2 className="smallcaps text-sm text-ink-soft">Listening</h2>
            <ul className="mt-3 space-y-1 font-display text-xl">{now.listening.map((l) => <li key={l}>— {l}</li>)}</ul>
          </Reveal>
        </div>
      </section>
    </>
  );
}
