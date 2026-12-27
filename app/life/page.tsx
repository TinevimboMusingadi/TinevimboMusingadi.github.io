import type { Metadata } from 'next';
import Link from 'next/link';
import PageHead from '@/components/ui/PageHead';
import Photo from '@/components/ui/Photo';
import Timeline from '@/components/story/Timeline';
import { gallery } from '@/content/life';
import { site } from '@/content/site';

export const metadata: Metadata = { title: 'About', description: 'About Tinevimbo Musingadi: a full timeline of research, engineering, talks and prizes, and photos from along the way.' };

export default function Life() {
  return (
    <>
      <PageHead title="About me">
        <p>I’m a researcher-engineer from {site.location}, studying Information Security and Assurance at the Harare Institute of Technology. I like problems where nobody has written the tutorial yet.</p>
        <p className="mt-4">I’ve shipped learning tools to more than 300 students at 10 institutions with Educait, many of them on slow connections and shared devices, and worked on Shona speech data at the Quantilytix AI Lab.</p>
        <p className="mt-4"><Link href="/now/" className="link">What I’m working on now</Link></p>
      </PageHead>
      <section className="mx-auto max-w-5xl px-6">
        <h2 className="mb-5 text-2xl font-semibold">Timeline</h2>
        <Timeline />
      </section>
      <section className="mx-auto max-w-5xl px-6 pt-20">
        <h2 className="mb-6 text-2xl font-semibold">Photos</h2>
        <ul className="columns-2 gap-5 md:columns-3">
          {gallery.map((g) => (
            <li key={g.name} className="mb-6 break-inside-avoid">
              <Photo name={g.name} alt={g.alt} className="h-auto w-full" />
              <p className="mt-2 text-sm text-ink-soft">{g.caption.charAt(0).toUpperCase() + g.caption.slice(1).replace(' · ', ', ')}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
