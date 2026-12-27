import Link from 'next/link';
import type { ReactNode } from 'react';
import Photo from '@/components/ui/Photo';
import ProjectCard from '@/components/story/ProjectCard';
import Tours from '@/components/ui/Tours';
import { projects } from '@/content/projects';
import { roadmap, story, victories } from '@/content/story';
import { site } from '@/content/site';

const selected = ['kwtfs', 'weight-space-programming', 'steering-tpu', 'grpo-tpu', 'keeper', 'musika'].map((s) => projects.find((p) => p.slug === s)!);

function Section({ title, more, children }: { title: string; more?: ReactNode; children: ReactNode }) {
  return (
    <section className="mx-auto max-w-5xl px-6 pt-24">
      <div className="mb-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="text-3xl font-semibold tracking-tight">{title}</h2>
        {more}
      </div>
      {children}
    </section>
  );
}

export default function Home() {
  return (
    <>
      <section className="mx-auto grid max-w-5xl items-center gap-12 px-6 pt-14 md:grid-cols-[1.35fr_1fr] md:pt-20">
        <div>
          <h1 className="text-5xl font-semibold leading-[1.05] tracking-tight md:text-6xl">{site.name}</h1>
          <p className="mt-5 text-xl text-ink md:text-2xl">AI researcher and engineer in Harare, Zimbabwe.</p>
          <p className="mt-5 max-w-xl text-lg text-ink-soft">
            I study how language models reason, and how to look inside them and change them. Then I build the systems and products that put those ideas to work, from TPU clusters to AI agents.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/workshop/" className="btn btn-main">See my projects</Link>
            <a href={site.links.linkedin} className="btn">Contact me on LinkedIn</a>
          </div>
        </div>
        <Photo name="econet-portrait" alt="Tinevimbo at the Econet AI hackathon, arms crossed" priority className="aspect-[4/5] w-full max-w-sm object-top md:justify-self-end" />
      </section>

      <Section title="Selected work" more={<Link href="/research/" className="link">All research</Link>}>
        <ul className="grid gap-x-12 gap-y-10 md:grid-cols-2">
          {selected.map((p) => <li key={p.slug} className="border-t border-paper-3 pt-6"><ProjectCard p={p} brief /></li>)}
        </ul>
      </Section>

      <Section title="My story, in short" more={<Link href="/life/" className="link">Full timeline and photos</Link>}>
        <ol className="grid gap-x-12 gap-y-14 md:grid-cols-2">
          {story.map((s) => (
            <li key={s.id} id={s.id}>
              <Photo name={s.photo} alt={s.alt} className={`aspect-[3/2] w-full ${s.crop}`} />
              <h3 className="mt-5 text-xl font-semibold">{s.title}</h3>
              <p className="mt-0.5 text-sm text-ink-faint">{s.when}</p>
              <p className="mt-2 text-ink-soft">{s.text}</p>
              {'href' in s && <a href={site.links[s.href]} className="link mt-2 inline-block">{s.link}</a>}
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Awards">
        <ul className="border-b border-paper-3">
          {victories.map((v) => (
            <li key={v.title} className="grid gap-x-6 border-t border-paper-3 py-4 md:grid-cols-[1.2fr_1fr_1.4fr]">
              <h3 className="font-semibold">{v.title}</h3>
              <p>{v.result.replace(' · ', ', ')}</p>
              <p className="text-ink-soft">{v.where.replace(' · ', ', ')}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="What’s next">
        <ul className="grid gap-8 md:grid-cols-3">
          {roadmap.filter((r) => !('placeholder' in r)).map((r) => <li key={r.title}><h3 className="font-semibold">{r.title}</h3><p className="mt-1 text-ink-soft">{r.note}</p></li>)}
        </ul>
      </Section>

      <Section title="Look around in 3D">
        <Tours />
      </Section>
    </>
  );
}
