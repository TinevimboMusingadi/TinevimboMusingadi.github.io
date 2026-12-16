import type { ReactNode } from 'react';
import Reveal from '@/components/motion/Reveal';

export default function PageHead({ roman, kicker, title, children }: { roman: string; kicker: string; title: ReactNode; children?: ReactNode }) {
  return (
    <header className="mx-auto max-w-6xl px-6 pb-12 pt-36 md:px-10 md:pt-44">
      <Reveal>
        <div className="mb-8 flex items-baseline gap-5">
          <span className="font-display text-6xl font-light italic text-chalk">{roman}</span>
          <span className="smallcaps text-sm text-ink-soft">{kicker}</span>
          <span aria-hidden className="h-px flex-1 bg-gradient-to-r from-ink/30 to-transparent" />
        </div>
        <h1 className="max-w-4xl font-display text-5xl font-medium leading-[1.02] tracking-tight md:text-7xl">{title}</h1>
        {children && <div className="mt-8 max-w-3xl text-lg text-ink-soft md:text-xl">{children}</div>}
      </Reveal>
    </header>
  );
}
