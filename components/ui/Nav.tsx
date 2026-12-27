'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { nav, site } from '@/content/site';

export default function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  const current = (href: string) => (path?.startsWith(href.replace(/\/$/, '')) ? 'page' as const : undefined);
  const item = 'text-ink-soft hover:text-ink aria-[current]:font-medium aria-[current]:text-accent';

  return (
    <header className="sticky top-0 z-50 border-b border-paper-3 bg-paper/90 backdrop-blur-md">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:bg-paper focus:px-3 focus:py-1">Skip to content</a>
      <nav className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6" aria-label="Main">
        <Link href="/" className="font-semibold tracking-tight">{site.name}</Link>
        <ul className="hidden items-center gap-8 text-[0.95rem] md:flex">
          {nav.map((n) => <li key={n.href}><Link href={n.href} aria-current={current(n.href)} className={item}>{n.label}</Link></li>)}
        </ul>
        <button className="-mr-2 grid h-11 w-11 place-items-center md:hidden" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="menu" onClick={() => setOpen((o) => !o)}>
          <svg aria-hidden width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d={open ? 'M5 5 L17 17 M17 5 L5 17' : 'M3 7 H19 M3 15 H19'} /></svg>
        </button>
      </nav>
      {open && (
        <ul id="menu" className="border-t border-paper-3 px-6 py-3 md:hidden">
          {nav.map((n) => <li key={n.href}><Link href={n.href} aria-current={current(n.href)} className={`block py-3 text-lg ${item}`}>{n.label}</Link></li>)}
        </ul>
      )}
    </header>
  );
}
