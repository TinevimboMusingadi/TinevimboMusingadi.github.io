'use client';
import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { bays, START } from '../layout';
import { setState, usePalazzo, type Place } from '../store';
import { Plan, roman } from './Fallback';
import { CloseButton, quill, ring, sheet, useDialog } from './ReadingPanel';
import { useCoarse } from './TouchPad';

export interface PlaceInfo { id: Place; name: string; latin: string; blurb: string; mark: string }
export const places: PlaceInfo[] = [
  { id: 'plaza', name: 'The Plaza', latin: 'Platea', blurb: 'Outside, facing the building', mark: '·' },
  { id: 'entrance', name: 'The Entrance', latin: 'Introitus', blurb: 'The vaulted corridor behind the bronze gate', mark: '·' },
  { id: 'arena', name: 'The Arena', latin: 'Harena', blurb: 'The open-air ring where all seven doors meet', mark: '·' },
  ...bays.map((b) => ({ id: b.id, name: b.name, latin: b.latin, blurb: b.blurb, mark: roman[b.bay] })),
];

type Pose = { x: number; z: number; yaw: number };
let last: Pose = { x: START.x, z: START.z, yaw: 0 }; // kept so a newly opened plan starts with the arrow in the right spot
const EDGE = 47; // the plaza is larger than the drawing: hold the arrow at the rim

/** Fills a square Plan. One metre is 1% of the width, so the compositor alone moves it. */
function Arrow({ size }: { size: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const draw = () => {
      const k = Math.min(1, EDGE / Math.max(1, Math.hypot(last.x, last.z)));
      if (ref.current) ref.current.style.transform = `translate(${last.x * k}%, ${last.z * k}%) rotate(${-last.yaw}rad)`;
    };
    const on = (e: Event) => { last = (e as CustomEvent<Pose>).detail; draw(); };
    draw();
    window.addEventListener('palazzo:pose', on);
    return () => window.removeEventListener('palazzo:pose', on);
  }, []);
  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center will-change-transform">
      <svg width={size} height={size} viewBox="-10 -10 20 20"><path d="M0 -9 L6.5 7.5 L0 4 L-6.5 7.5 Z" fill="#b5432a" stroke="#f3e9d2" strokeWidth="1.6" strokeLinejoin="round" /></svg>
    </div>
  );
}

const go = (id: Place) => setState({ travel: id });

export default function MiniMap({ expanded, onExpand }: { expanded: boolean; onExpand: (open: boolean) => void }) {
  const open = usePalazzo((s) => s.open), place = usePalazzo((s) => s.place);
  const coarse = useCoarse();
  return (
    <div className={`relative w-24 p-1 sm:w-44 sm:p-2 ${sheet}`}>
      <div className="relative aspect-square">
        {/* rooms are too small for a thumb here, so on touch the whole plan opens instead */}
        <Plan open={open} place={place} onRoom={coarse ? undefined : go} className="block size-full" />
        <Arrow size={14} />
      </div>
      <button
        type="button" aria-label="Open the plan and travel to a room" aria-haspopup="dialog" aria-expanded={expanded} aria-keyshortcuts="M" onClick={() => onExpand(true)}
        className={coarse ? `absolute inset-0 touch-manipulation ${ring}` : `mt-1 flex min-h-9 w-full items-center justify-center gap-2 border-t border-ink/20 text-base text-ink hover:text-chalk ${ring}`}
      >
        {!coarse && <><Key>M</Key> <span>the plan</span></>}
      </button>
    </div>
  );
}

export function Key({ children }: { children: string }) {
  return <kbd className="inline-grid h-6 min-w-6 place-items-center rounded-[2px] border border-ink/50 bg-paper-2 px-1.5 font-display text-sm font-semibold leading-none text-ink shadow-[0_1px_0_rgba(59,42,26,0.5)]">{children}</kbd>;
}

/** The full plan. Lives at the top of the HUD so it can cover the view. */
export function PlanDialog({ expanded, onExpand }: { expanded: boolean; onExpand: (open: boolean) => void }) {
  return <AnimatePresence>{expanded && <Expanded key="plan" onClose={() => onExpand(false)} />}</AnimatePresence>;
}

function Expanded({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const open = usePalazzo((s) => s.open), place = usePalazzo((s) => s.place);
  useDialog(ref, 'm', onClose);
  const travel = (id: Place) => { go(id); onClose(); };
  return (
    <div className="pointer-events-auto absolute inset-0 z-20 grid place-items-center p-3 sm:p-6">
      <motion.div aria-hidden initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} onClick={onClose} className="absolute inset-0 bg-ink/45" />
      <motion.div
        ref={ref}
        role="dialog" aria-modal="true" aria-labelledby="palazzo-plan-title" tabIndex={-1}
        initial={{ opacity: 0, y: 24, rotate: -0.6 }} animate={{ opacity: 1, y: 0, rotate: 0 }} exit={{ opacity: 0, y: 16 }} transition={{ duration: 0.45, ease: quill }}
        className={`relative flex max-h-full min-h-0 w-full max-w-4xl flex-col text-ink outline-none! ${sheet}`}
      >
        <div className="flex items-center justify-between gap-4 border-b border-ink/20 py-2 pl-5 pr-2 sm:pl-7">
          <h2 id="palazzo-plan-title" className="font-display text-2xl font-semibold sm:text-3xl">The plan <span className="ml-1 font-hand text-xl font-normal text-chalk">pick a room to go there</span></h2>
          <CloseButton onClick={onClose} label="Close the plan" />
        </div>
        <div data-lenis-prevent className="grid min-h-0 flex-1 overflow-y-auto overscroll-contain md:grid-cols-[1.1fr_1fr]">
          <div className="grid place-items-center p-4 sm:p-6">
            <div className="relative aspect-square w-full max-w-[15rem] md:max-w-[26rem]">
              <Plan open={open} place={place} onRoom={travel} className="block size-full" />
              <Arrow size={22} />
            </div>
          </div>
          <ul className="border-t border-ink/20 p-2 md:border-l md:border-t-0">
            {places.map((p) => (
              <li key={p.id}>
                <button
                  type="button" onClick={() => travel(p.id)} aria-current={p.id === place ? 'location' : undefined}
                  className={`flex min-h-11 w-full touch-manipulation items-baseline gap-3 px-3 py-1.5 text-left transition-colors hover:bg-paper-3 ${p.id === place ? 'bg-paper-2' : ''} ${ring}`}
                >
                  <span aria-hidden className="w-7 shrink-0 font-display text-lg italic text-chalk">{p.mark}</span>
                  <span className="min-w-0 leading-snug">
                    <span className="font-display text-xl font-semibold">{p.name}</span>
                    {p.id === place ? <span className="ml-2 font-hand text-lg text-chalk">you are here</span> : open.has(p.id) && <span className="ml-2 font-hand text-lg text-ink-soft">door open</span>}
                    <span className="block text-base text-ink-soft">{p.blurb}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </motion.div>
    </div>
  );
}
