'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { nav } from '@/content/site';

export default function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => setOpen(false), [path]);

  const active = (href: string) => (href === '/' ? path === '/' : path?.startsWith(href.replace(/\/$/, '')));

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
        scrolled ? 'bg-paper/85 shadow-[0_1px_0_rgba(59,42,26,0.15)] backdrop-blur-md' : 'bg-transparent'
      }`}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:bg-paper focus:px-3 focus:py-1">
        Skip to content
      </a>
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 md:px-10" aria-label="Main">
        <Link href="/" className="group flex items-baseline gap-2">
          <span className="font-display text-2xl font-semibold italic tracking-tight">Tinevimbo</span>
          <span className="font-hand text-lg text-chalk transition-transform duration-500 group-hover:-rotate-6">codex</span>
        </Link>
        <ul className="hidden items-center gap-7 md:flex">
          {nav.slice(1).map((n) => (
            <li key={n.href}>
              <Link
                href={n.href}
                className={`group relative text-[0.95rem] tracking-wide transition-colors ${active(n.href) ? 'text-chalk' : 'text-ink hover:text-chalk'}`}
              >
                <span className="mr-1 font-display text-xs italic text-ink-faint">{n.roman}</span>
                {n.label}
                <span
                  className={`absolute -bottom-1 left-0 h-px bg-chalk transition-all duration-500 ${active(n.href) ? 'w-full' : 'w-0 group-hover:w-full'}`}
                />
              </Link>
            </li>
          ))}
        </ul>
        <button
          className="flex h-10 w-10 items-center justify-center md:hidden"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          <svg width="26" height="18" viewBox="0 0 26 18" className="ink-stroke" style={{ strokeWidth: 1.6 }}>
            <path d={open ? 'M3 2 L23 16 M3 16 L23 2' : 'M2 3 Q13 1 24 3 M2 9 Q13 11 24 9 M2 15 Q13 13 24 15'} />
          </svg>
        </button>
      </nav>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}
            className="border-t border-ink/10 bg-paper md:hidden"
          >
            <ul className="space-y-1 px-6 py-6">
              {nav.map((n) => (
                <li key={n.href}>
                  <Link href={n.href} className="flex items-baseline gap-4 py-2 font-display text-3xl">
                    <span className="w-10 text-base italic text-chalk">{n.roman}</span>
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
