import type { Metadata } from 'next';
import PageHead from '@/components/ui/PageHead';
import Plate from '@/components/ink/Plate';
import Reveal from '@/components/motion/Reveal';
import { gallery } from '@/content/life';

export const metadata: Metadata = { title: 'Life', description: 'Podiums, posters, friends from Lagos to Nyanga, braai days and mountain views.' };

export default function Life() {
  return (
    <>
      <PageHead roman="VI" kicker="Vita" title={<>The life between the <em className="text-chalk">commits</em>.</>}>
        Every photo starts in sepia, like an old plate. Hover over it, or scroll it into view, and it blooms back into colour.
      </PageHead>
      <section className="mx-auto max-w-7xl px-6 pb-24 md:px-10">
        <ul className="grid auto-rows-[180px] grid-cols-2 gap-4 md:auto-rows-[220px] md:grid-cols-4 md:gap-6">
          {gallery.map((g, i) => (
            <Reveal
              as="li"
              key={g.name}
              delay={(i % 4) * 0.06}
              className={`${g.span === 'tall' ? 'row-span-2' : ''} ${g.span === 'wide' ? 'col-span-2' : ''}`}
            >
              <Plate name={g.name} alt={g.alt} className="flex h-full flex-col [&>div]:flex-1" tilt={i % 3 === 0 ? -0.6 : i % 3 === 1 ? 0.5 : 0} />
              <p className="mt-1.5 font-hand text-base text-ink-soft">{g.caption}</p>
            </Reveal>
          ))}
        </ul>
      </section>
    </>
  );
}
