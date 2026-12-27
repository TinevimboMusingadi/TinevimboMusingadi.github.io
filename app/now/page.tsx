import type { Metadata } from 'next';
import PageHead from '@/components/ui/PageHead';
import { now } from '@/content/life';

export const metadata: Metadata = { title: 'Now', description: 'What Tinevimbo is working on this month.' };

export default function Now() {
  const date = new Date(now.updated).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <>
      <PageHead title="What I’m doing now">Updated {date}</PageHead>
      <section className="mx-auto max-w-5xl px-6">
        <ul className="border-b border-paper-3">
          {now.doing.map((d) => (
            <li key={d.title} className="border-t border-paper-3 py-5">
              <h2 className="text-lg font-semibold">{d.href ? <a href={d.href} className="hover:text-accent">{d.title}</a> : d.title}</h2>
              <p className="mt-1 text-ink-soft">{d.note}</p>
            </li>
          ))}
        </ul>
        <div className="mt-12 grid gap-10 md:grid-cols-2">
          <div><h2 className="font-semibold">Learning</h2><ul className="mt-2 text-ink-soft">{now.learning.map((l) => <li key={l}>{l}</li>)}</ul></div>
          <div><h2 className="font-semibold">Listening to</h2><ul className="mt-2 text-ink-soft">{now.listening.map((l) => <li key={l}>{l}</li>)}</ul></div>
        </div>
      </section>
    </>
  );
}
