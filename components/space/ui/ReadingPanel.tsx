'use client';
import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { getState, setState, useSpace, type Panel } from '../store';
import { CloseButton, drift, placeInfo, useDialog, useMedia } from './kit';

export default function ReadingPanel() {
  const panel = useSpace((s) => s.panel);
  return <AnimatePresence>{panel && <Leaf key={panel.title} panel={panel} />}</AnimatePresence>;
}

/** Text thrown onto the inside of the visor: no card, just the dark side of the glass and one lit edge in the colour of the place. */
function Leaf({ panel }: { panel: Panel }) {
  const ref = useRef<HTMLDivElement>(null), opened = useRef(0);
  const wide = useMedia('(min-width: 640px)');
  const close = () => setState({ panel: null });
  useDialog(ref, 'e', close);
  useEffect(() => { opened.current = performance.now(); }, []);
  const away = wide ? { x: 60, y: 0, opacity: 0 } : { x: 0, y: 60, opacity: 0 };
  return (
    <div className="sw-layer sw-on" style={{ zIndex: 30, ['--place' as string]: placeInfo(getState().place).color }}>
      <motion.div aria-hidden initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} className="sw-leaf-shade"
        onClick={() => { if (performance.now() - opened.current > 350) close(); /* a double click on the exhibit must not close it */ }} />
      <motion.div ref={ref} role="dialog" aria-modal="true" aria-labelledby="space-leaf-title" tabIndex={-1} className="sw-leaf"
        initial={away} animate={{ x: 0, y: 0, opacity: 1 }} exit={away} transition={{ duration: 0.5, ease: drift }}>
        <motion.span aria-hidden className="sw-leaf-edge" initial={wide ? { scaleY: 0 } : { scaleX: 0 }} animate={{ scaleX: 1, scaleY: 1 }} transition={{ duration: 0.8, ease: drift }} />
        <div className="sw-leaf-head">
          <p>{panel.kicker}</p>
          <CloseButton onClick={close} label="Close" k="E" />
        </div>
        <div data-lenis-prevent className="sw-leaf-body">
          <h2 id="space-leaf-title">{panel.title}</h2>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {panel.image && <img src={panel.image} alt={panel.title} />}
          {panel.body.split(/\n+/).map((t, i) => <p key={i}>{t}</p>)}
          {panel.href && <a href={panel.href} target="_blank" rel="noopener noreferrer" className="sw-cta">{panel.hrefLabel ?? 'Read more'} <span aria-hidden>↗</span><span className="sr-only"> (opens in a new tab)</span></a>}
          {panel.href?.startsWith('/dimentional-dynamics/') && panel.href.endsWith('.html') && (
            <div className="mt-4">
              <a href="/dimentional-dynamics/#experiments" target="_blank" rel="noopener noreferrer" className="sw-cta">
                All 48 experiments <span aria-hidden>↗</span><span className="sr-only"> (opens in a new tab)</span>
              </a>
            </div>
          )}
          {panel.credit && <p className="sw-credit">{panel.credit}</p>}
        </div>
      </motion.div>
    </div>
  );
}
