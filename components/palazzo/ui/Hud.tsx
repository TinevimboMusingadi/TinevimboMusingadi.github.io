'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { activateFocused, getState, setState, usePalazzo, type Place } from '../store';
import MiniMap, { Key, PlanDialog, places } from './MiniMap';
import ReadingPanel, { quill, ring, sheet } from './ReadingPanel';
import TitleScreen, { Controls } from './TitleScreen';
import TouchPad, { useCoarse } from './TouchPad';

const infoOf = (id: Place) => places.find((p) => p.id === id) ?? places[0];

export default function Hud({ loading }: { loading: boolean }) {
  const started = usePalazzo((s) => s.started);
  const reading = usePalazzo((s) => s.panel !== null);
  const [map, setMap] = useState(false);
  const [help, setHelp] = useState(false);
  const ui = useRef({ map, help });
  useEffect(() => { ui.current = { map, help }; });

  // The printed plan stays in the page underneath; keep Tab and screen readers out of it while the building covers it.
  useEffect(() => {
    const plan = document.getElementById('palazzo-plan');
    plan?.setAttribute('inert', '');
    return () => plan?.removeAttribute('inert');
  }, []);

  // One listener for every shortcut. Capture + stopImmediatePropagation, so the key that opens a dialog can't also close it.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const s = getState();
      if (!s.started || s.panel || ui.current.map || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target instanceof HTMLElement ? e.target : null;
      if (t?.closest('input, textarea, select')) return;
      const k = e.key.toLowerCase();
      if (k === 'enter' && t?.closest('a, button')) return;
      if (k === 'e' || k === 'enter') { if (!e.repeat) activateFocused(); }
      else if (k === 'm') { if (!e.repeat) { setHelp(false); setMap(true); } }
      else if (k === 'h' || k === '?') { if (!e.repeat) setHelp((h) => !h); }
      else if (k === 'v') { if (!e.repeat) setState({ view: s.view === 'sky' ? 'walk' : 'sky' }); }
      else if (k === 't') { if (!e.repeat) setState({ view: s.view === 'tour' ? 'walk' : 'tour' }); }
      else if (k === 'escape' && ui.current.help) setHelp(false);
      else if (k === 'escape' && s.view !== 'walk') setState({ view: 'walk' });
      else return;
      e.preventDefault(); e.stopImmediatePropagation();
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="pointer-events-none absolute inset-0 z-10 text-ink">
        <AnimatePresence>{!started && <TitleScreen key="title" loading={loading} />}</AnimatePresence>

        <div className="absolute left-[max(0.75rem,env(safe-area-inset-left))] top-[max(0.75rem,env(safe-area-inset-top))] flex max-w-[55vw] flex-col items-start gap-1.5">
          {started && <PlaceName />}
          <Link href="/explore/" className={`${started ? '' : 'md:absolute md:left-[calc(100vw-13rem)] '}pointer-events-auto inline-flex min-h-11 touch-manipulation items-center gap-2 whitespace-nowrap px-3 text-base text-ink hover:text-chalk sm:min-h-9 ${sheet} ${ring}`}>
            <span aria-hidden>←</span> Leave the building
          </Link>
        </div>

        {started && (
          <>
            <div className="pointer-events-auto absolute right-[max(0.75rem,env(safe-area-inset-right))] top-[max(0.75rem,env(safe-area-inset-top))] flex flex-col items-end gap-1.5">
              <div className="flex gap-1.5">
                <MusicButton />
                <IconButton label="Controls" expanded={help} shortcut="H" onClick={() => setHelp((h) => !h)}>
                  <path d="M9 9.2 C 9 4.6, 17.2 4.8, 17 9.4 C 16.9 12.4, 13 12.6, 13 16 M13 20 v.4" />
                </IconButton>
              </div>
              <MiniMap expanded={map} onExpand={setMap} />
              <AnimatePresence>
                {help && (
                  <motion.div key="help" role="region" aria-label="Controls" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }} className={`absolute right-0 top-[3.125rem] z-10 w-max max-w-[calc(100vw-1.5rem)] p-5 ${sheet}`}>
                    <Controls />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            {!reading && !map && <><Prompt /><Views /><TouchPad /></>}
            <PlanDialog expanded={map} onExpand={setMap} />
            <ReadingPanel />
          </>
        )}
      </div>
    </MotionConfig>
  );
}

/** Other ways to see the building: circling above it, or being led through every room. */
function Views() {
  const view = usePalazzo((s) => s.view);
  const busy = usePalazzo((s) => s.focus !== null); // on touch screens the prompt needs this corner
  const pick = (v: 'sky' | 'tour') => setState({ view: view === v ? 'walk' : v });
  const cls = (on: boolean) => `pointer-events-auto inline-flex min-h-11 touch-manipulation items-center gap-2 px-3 text-base ${on ? 'text-chalk' : 'text-ink hover:text-chalk'} ${sheet} ${ring}`;
  return (
    <div className={`absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] right-[max(0.75rem,env(safe-area-inset-right))] flex flex-col items-end gap-1.5 ${busy ? 'pointer-coarse:hidden' : ''}`}>
      <button type="button" aria-pressed={view === 'tour'} onClick={() => pick('tour')} className={cls(view === 'tour')}><span className="hidden pointer-fine:inline"><Key>T</Key></span>{view === 'tour' ? 'Leave the tour' : 'Guided tour'}</button>
      <button type="button" aria-pressed={view === 'sky'} onClick={() => pick('sky')} className={cls(view === 'sky')}><span className="hidden pointer-fine:inline"><Key>V</Key></span>{view === 'sky' ? 'Back to the ground' : 'View from above'}</button>
    </div>
  );
}

/** Announces a new place large in the middle of the view, then keeps its name in the corner. */
function PlaceName() {
  const place = usePalazzo((s) => s.place);
  const [shown, setShown] = useState<Place>(place);
  const [big, setBig] = useState(true);
  useEffect(() => {
    if (place === shown) return;
    const t = setTimeout(() => { setShown(place); setBig(true); }, 300); // hovering on a threshold shouldn't flicker
    return () => clearTimeout(t);
  }, [place, shown]);
  useEffect(() => {
    if (!big) return;
    const t = setTimeout(() => setBig(false), 2400);
    return () => clearTimeout(t);
  }, [big, shown]);
  const p = infoOf(shown);
  return (
    <>
      <p role="status" className={`px-3 py-1.5 leading-none ${sheet}`}>
        <span className="font-display text-xl font-semibold sm:text-2xl">{p.name}</span>
        <span lang="la" className="ml-2 font-hand text-lg text-chalk">{p.latin}</span>
      </p>
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-[24%] flex justify-center px-4">
        <AnimatePresence mode="wait">
          {big && (
            <motion.div
              key={shown}
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, y: 0, scale: 1, transition: { duration: 0.8, ease: quill } }}
              exit={{ opacity: 0, x: '-32vw', y: '-20vh', scale: 0.35, transition: { duration: 0.6, ease: [0.6, 0, 0.3, 1] } }}
              className={`max-w-lg px-8 py-5 text-center sm:px-12 ${sheet}`}
            >
              <p className="font-hand text-2xl leading-none text-chalk">{p.latin}</p>
              <p className="font-display text-4xl font-medium leading-tight tracking-tight sm:text-6xl">{p.name}</p>
              <p className="mt-1 text-base leading-snug text-ink-soft sm:text-lg">{p.blurb}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}

/** What E would do right now. On touch it moves right, clear of the walking pad. */
function Prompt() {
  const focus = usePalazzo((s) => s.focus);
  const coarse = useCoarse();
  return (
    <div className={`absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] flex ${coarse ? 'left-[10.5rem] right-[max(1rem,env(safe-area-inset-right))] justify-end sm:justify-center' : 'inset-x-4 justify-center'}`}>
      <span role="status" className="sr-only">{focus ? `${focus.label}${coarse ? '' : ', press E'}` : ''}</span>
      <AnimatePresence mode="wait">
        {focus && (
          <motion.button
            key={focus.id} type="button" aria-keyshortcuts="E" onClick={activateFocused}
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} transition={{ duration: 0.2 }}
            className={`pointer-events-auto flex touch-manipulation items-center gap-3 text-left font-display font-semibold leading-tight hover:text-chalk ${coarse ? 'min-h-16 border-2! border-chalk! px-5 py-3 text-xl active:bg-paper-3' : 'min-h-11 px-4 py-2 text-xl'} ${sheet} ${ring}`}
          >
            {!coarse && <Key>E</Key>}
            <span>{focus.label}</span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

function IconButton({ label, onClick, pressed, expanded, shortcut, children }: { label: string; onClick: () => void; pressed?: boolean; expanded?: boolean; shortcut?: string; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={shortcut ? `${label} (${shortcut})` : label} aria-pressed={pressed} aria-expanded={expanded} aria-keyshortcuts={shortcut} onClick={onClick} className={`grid size-11 touch-manipulation place-items-center text-ink hover:text-chalk ${sheet} ${ring}`}>
      <svg aria-hidden width="26" height="26" viewBox="0 0 26 26" className="ink-stroke" style={{ stroke: 'currentColor', strokeWidth: 1.6 }}>{children}</svg>
    </button>
  );
}

function MusicButton() {
  const music = usePalazzo((s) => s.music);
  return (
    <IconButton label="Music" pressed={music} onClick={() => setState({ music: !music })}>
      <path d="M9.5 19 V6 L20 4 V17 M9.5 9.5 L20 7.5" />
      <ellipse cx="6.8" cy="19.2" rx="2.8" ry="2.1" fill={music ? 'currentColor' : 'none'} />
      <ellipse cx="17.2" cy="17.2" rx="2.8" ry="2.1" fill={music ? 'currentColor' : 'none'} />
      {!music && <path d="M3 3 Q13 12 23 23" className="ink-chalk" style={{ strokeWidth: 2 }} />}
    </IconButton>
  );
}
