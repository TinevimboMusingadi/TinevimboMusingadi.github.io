'use client';
import { motion, useReducedMotion } from 'framer-motion';
import { site } from '@/content/site';
import { setState } from '../store';
import { Key } from './MiniMap';
import { quill, ring, sheet } from './ReadingPanel';
import { useCoarse } from './TouchPad';

export function Controls() {
  const coarse = useCoarse();
  const rows: [string[], string][] = coarse
    ? [[['Left pad'], 'walk'], [['Drag'], 'look around'], [['Button'], 'open doors and read'], [['Plan'], 'travel to a room']]
    : [[['W', 'A', 'S', 'D'], 'walk'], [['←', '→'], 'turn'], [['Drag'], 'look around'], [['Shift'], 'walk faster'], [['E'], 'open and read'], [['M'], 'the plan']];
  return (
    <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1.5 text-base leading-tight text-ink">
      {rows.map(([keys, does]) => (
        <div key={does} className="contents">
          <dt className="flex gap-1">{keys.map((k) => <Key key={k}>{k}</Key>)}</dt>
          <dd>{does}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function TitleScreen({ loading }: { loading: boolean }) {
  const still = useReducedMotion();
  const enter = (music: boolean) => setState({ started: true, music });
  return (
    <motion.div
      exit={{ opacity: 0, y: -40 }} transition={{ duration: 0.7, ease: quill }}
      className="pointer-events-none absolute inset-0 z-10 flex items-end justify-center p-3 sm:items-center sm:p-8 md:justify-start md:pl-[7vw]"
    >
      <motion.section
        aria-labelledby="palazzo-title"
        initial={{ opacity: 0, y: 30, rotate: 0.8 }} animate={{ opacity: 1, y: 0, rotate: -0.4 }} transition={{ duration: 0.9, ease: quill }}
        className={`pointer-events-auto relative flex max-h-full w-full max-w-[27rem] flex-col text-ink ${sheet}`}
      >
        <span aria-hidden className="pointer-events-none absolute inset-2 border border-ink/35" />
        <span aria-hidden className="pointer-events-none absolute inset-3 border border-gold/50" />
        <div data-lenis-prevent className="m-3 min-h-0 overflow-y-auto overscroll-contain px-5 py-5 text-center sm:px-8 sm:py-8">
          <svg aria-hidden viewBox="0 0 200 46" className="mx-auto h-9 w-40 sm:h-11">
            {/* three arches of the facade */}
            <path className="ink-stroke" d="M6 44 H194 M10 6 H190 M14 10 H186 M20 44 V28 a18 16 0 0 1 36 0 V44 M82 44 V28 a18 16 0 0 1 36 0 V44 M144 44 V28 a18 16 0 0 1 36 0 V44" />
            <path className="ink-stroke ink-chalk" d="M66 12 V44 M72 12 V44 M128 12 V44 M134 12 V44" />
          </svg>
          <h1 id="palazzo-title" className="mt-3 font-display text-[clamp(2.8rem,11vw,4.2rem)] font-medium leading-[0.95] tracking-tight">Il <em className="text-chalk">Colosseo</em></h1>
          <p className="mt-1 font-display text-2xl italic">di {site.name}</p>
          <p className="mx-auto mt-4 max-w-xs text-lg leading-snug text-ink-soft">Seven rooms open off one arena, and each holds a part of what I make. Push the gate and come in.</p>

          <button
            type="button" disabled={loading} onClick={() => enter(true)}
            className={`relative mt-6 min-h-14 w-full touch-manipulation border border-ink px-6 py-3 font-display text-2xl font-semibold transition-colors ${ring} ${loading ? 'bg-paper-2 text-ink-soft' : 'bg-ink text-paper hover:bg-chalk focus-visible:outline-paper!'}`}
          >
            {loading ? 'Drawing the building…' : 'Enter'}
            {loading && (
              <svg aria-hidden viewBox="0 0 300 10" preserveAspectRatio="none" className="absolute inset-x-6 bottom-1.5 h-2.5 w-[calc(100%-3rem)]">
                <motion.path
                  className="ink-stroke ink-chalk" d="M2 6 C 40 1, 70 9, 120 5 S 220 2, 298 6"
                  initial={{ pathLength: still ? 1 : 0 }} animate={{ pathLength: 1 }}
                  transition={still ? { duration: 0 } : { duration: 1.8, ease: 'easeInOut', repeat: Infinity, repeatType: 'reverse' }}
                />
              </svg>
            )}
          </button>
          <button
            type="button" disabled={loading} onClick={() => enter(false)}
            className={`mt-1 min-h-11 touch-manipulation px-4 text-lg text-chalk underline decoration-chalk/40 underline-offset-4 hover:decoration-chalk disabled:text-ink-soft disabled:no-underline ${ring}`}
          >
            Enter without music
          </button>

          <div className="mt-4 flex justify-center border-t border-ink/20 pt-4 text-left"><Controls /></div>
          {/* a full page load on purpose: ?plan is read once, when the page starts */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/palazzo/?plan" className="ink-link mt-3 inline-flex min-h-11 items-center text-base">Read the plan on paper instead</a>
        </div>
      </motion.section>
    </motion.div>
  );
}
