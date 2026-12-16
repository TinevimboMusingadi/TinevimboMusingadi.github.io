import type { ReactNode } from 'react';
import Reveal from '@/components/motion/Reveal';

/** A chapter page: Roman numeral, kicker, display heading, and body. */
export default function Folio({
  id,
  roman,
  kicker,
  title,
  children,
  className = '',
}: {
  id: string;
  roman: string;
  kicker: string;
  title: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={`relative mx-auto max-w-6xl px-6 py-20 md:px-10 md:py-28 ${className}`} aria-labelledby={`${id}-h`}>
      <Reveal>
        <div className="mb-10 flex items-baseline gap-5">
          <span className="font-display text-6xl font-light italic text-chalk md:text-7xl">{roman}</span>
          <span className="smallcaps text-sm text-ink-soft">{kicker}</span>
          <span aria-hidden className="h-px flex-1 bg-gradient-to-r from-ink/30 to-transparent" />
        </div>
        <h2 id={`${id}-h`} className="max-w-4xl font-display text-4xl font-medium leading-[1.05] tracking-tight md:text-6xl">
          {title}
        </h2>
      </Reveal>
      <div className="mt-12">{children}</div>
    </section>
  );
}
