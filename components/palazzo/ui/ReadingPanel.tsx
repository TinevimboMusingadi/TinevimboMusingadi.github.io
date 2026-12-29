'use client';
import { useEffect, useRef, type RefObject } from 'react';
import { AnimatePresence, motion, useIsPresent } from 'framer-motion';
import { setState, usePalazzo, type Panel } from '../store';
import { useMedia } from './TouchPad';

/** Opaque parchment, so text reads over any view (a backdrop blur over the canvas is too slow here). */
export const sheet = 'border border-ink/30 bg-paper [background-image:var(--grain)] shadow-[0_14px_40px_-16px_rgba(59,42,26,0.75)]';
/** Focus ring drawn inside the parchment, where it has contrast. */
export const ring = 'focus-visible:outline-offset-[-5px]!';
export const quill = [0.22, 1, 0.36, 1] as const;

const scroll: Record<string, number> = { ArrowDown: 60, ArrowUp: -60, PageDown: 320, PageUp: -320 };

/**
 * Keyboard and focus handling for a dialog: moves focus in, keeps Tab inside, gives focus back, and closes on Escape or `closeKey`.
 * Other keys never reach the player behind it. Keyup is left alone so a key held while it opened is still released.
 */
export function useDialog(ref: RefObject<HTMLElement | null>, closeKey: string, onClose: () => void) {
  const live = useIsPresent(); // false while the closing animation plays
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useEffect(() => {
    const el = ref.current; if (!live || !el) return;
    const before = document.activeElement;
    el.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      e.stopImmediatePropagation();
      if (e.key === 'Escape' || e.key.toLowerCase() === closeKey) {
        e.preventDefault();
        if (!e.repeat) close.current(); // holding the key that opened it must not close it
      } else if (e.key === 'Tab') {
        const all = [...el.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')];
        if (!all.length) return e.preventDefault();
        const at = document.activeElement, first = all[0], last = all[all.length - 1], inside = el.contains(at) && at !== el;
        if (e.shiftKey ? !inside || at === first : at === last || !el.contains(at)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
      } else if (scroll[e.key]) { // focus rests on the dialog, not on the part that scrolls
        e.preventDefault();
        el.querySelector('[data-lenis-prevent]')?.scrollBy({ top: scroll[e.key] });
      }
    };
    window.addEventListener('keydown', key, true);
    return () => {
      window.removeEventListener('keydown', key, true);
      if (before instanceof HTMLElement && before !== document.body && before.isConnected) before.focus({ preventScroll: true });
      else if (el.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
    };
  }, [live, closeKey, ref]);
}

export function CloseButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className={`grid size-11 shrink-0 touch-manipulation place-items-center text-ink hover:text-chalk ${ring}`}>
      <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" className="ink-stroke" style={{ stroke: 'currentColor', strokeWidth: 1.7 }}><path d="M3 3.5 Q10 9 17 17 M17 3 Q11 10 3 17" /></svg>
    </button>
  );
}

export default function ReadingPanel() {
  const panel = usePalazzo((s) => s.panel);
  return <AnimatePresence>{panel && <Leaf key={panel.title} panel={panel} />}</AnimatePresence>;
}

function Leaf({ panel }: { panel: Panel }) {
  const ref = useRef<HTMLDivElement>(null);
  const opened = useRef(0);
  const wide = useMedia('(min-width: 640px)');
  const close = () => setState({ panel: null });
  useDialog(ref, 'e', close);
  useEffect(() => { opened.current = performance.now(); }, []);
  const away = wide ? { x: '105%', y: 0, opacity: 0 } : { x: 0, y: '105%', opacity: 0 };
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 overflow-hidden">
      <motion.div
        aria-hidden
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}
        onClick={() => { if (performance.now() - opened.current > 350) close(); /* a double click on the exhibit must not close it */ }}
        className="absolute inset-0 bg-gradient-to-t from-ink/55 to-ink/10 sm:bg-gradient-to-l"
      />
      <motion.div
        ref={ref}
        role="dialog" aria-modal="true" aria-labelledby="palazzo-leaf-title" tabIndex={-1}
        initial={away} animate={{ x: 0, y: 0, opacity: 1 }} exit={away}
        transition={{ duration: 0.6, ease: quill }}
        className={`absolute inset-x-0 bottom-0 flex max-h-[82dvh] select-text flex-col text-ink outline-none! sm:inset-y-4 sm:left-auto sm:right-4 sm:max-h-none sm:w-[min(29rem,calc(100vw-2rem))] ${sheet}`}
      >
        <span aria-hidden className="pointer-events-none absolute inset-2 border border-gold/45" />
        <div className="relative flex items-start justify-between gap-4 pl-7 pr-4 pt-4">
          <p className="pt-2 font-hand text-2xl leading-tight text-chalk">{panel.kicker}</p>
          <CloseButton onClick={close} label="Close this page" />
        </div>
        <div data-lenis-prevent className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-7 pb-[max(2rem,env(safe-area-inset-bottom))]">
          <h2 id="palazzo-leaf-title" className="font-display text-3xl font-semibold leading-[1.08] tracking-tight sm:text-4xl">{panel.title}</h2>
          <svg aria-hidden viewBox="0 0 300 10" className="mt-4 h-2.5 w-40"><path className="ink-stroke ink-chalk" d="M2 6 C 40 1, 70 9, 120 5 S 220 3, 298 6" /></svg>
          {panel.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={panel.image} alt={panel.title} className="mt-5 max-h-[46dvh] w-full border border-ink/20 bg-paper-3 object-contain p-1.5" />
          )}
          {panel.body.split(/\n+/).map((t, i) => <p key={i} className="mt-4 text-lg leading-relaxed">{t}</p>)}
          {panel.href && (
            <a href={panel.href} target="_blank" rel="noopener noreferrer" className={`mt-6 inline-flex min-h-11 touch-manipulation items-center gap-2 border border-chalk/60 px-4 py-2 text-chalk transition-colors hover:bg-chalk hover:text-paper ${ring}`}>
              {panel.hrefLabel ?? 'Read more'} <span aria-hidden>↗</span><span className="sr-only">(opens in a new tab)</span>
            </a>
          )}
          {panel.href?.startsWith('/dimentional-dynamics/') && panel.href.endsWith('.html') && (
            <div className="mt-4">
              <a href="/dimentional-dynamics/#experiments" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 text-chalk underline underline-offset-4">
                All 48 experiments <span aria-hidden>↗</span><span className="sr-only"> (opens in a new tab)</span>
              </a>
            </div>
          )}
          {panel.credit && <p className="mt-5 text-sm italic text-ink-soft">{panel.credit}</p>}
        </div>
      </motion.div>
    </div>
  );
}
