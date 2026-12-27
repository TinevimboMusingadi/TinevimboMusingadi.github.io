import type { ReactNode } from 'react';

export default function PageHead({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="mx-auto max-w-5xl px-6 pb-12 pt-16 md:pt-20">
      <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">{title}</h1>
      {children && <div className="mt-4 max-w-2xl text-lg text-ink-soft">{children}</div>}
    </header>
  );
}
