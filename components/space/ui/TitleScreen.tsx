'use client';
import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { site } from '@/content/site';
import { setState, useSpace } from '../store';
import { Btn, drift, Key, useCoarse } from './kit';

export function Controls() {
  const coarse = useCoarse(), walk = useSpace((s) => s.view === 'walk');
  const rows: [string[], string][] = coarse
    ? walk ? [[['Left stick'], 'walk'], [['Drag'], 'look around'], [['Jump'], 'leap']] : [[['Drag'], 'look around'], [['Tap'], 'open something to read']]
    : walk ? [[['W', 'A', 'S', 'D'], 'walk'], [['Drag'], 'look, or ← → to turn'], [['Shift'], 'run'], [['Space'], 'jump'], [['E'], 'use, read, throw'], [['M'], 'list of places'], [['V'], 'view from above']]
      : [[['←', '→'], 'previous or next place'], [['Drag'], 'look around'], [['Click'], 'open something to read'], [['M'], 'list of places'], [['V'], 'view from above']];
  return (
    <dl className="sw-controls">
      {rows.map(([keys, does]) => <div key={does}><dt>{keys.map((k) => <Key key={k}>{k}</Key>)}</dt><dd>{does}</dd></div>)}
    </dl>
  );
}

/** Set straight over the live world. */
export default function TitleScreen({ loading }: { loading: boolean }) {
  const [sound, setSound] = useState(false);
  return (
    <motion.section aria-labelledby="space-title" exit={{ opacity: 0 }} transition={{ duration: 0.8 }} className="sw-layer sw-title">
      <nav aria-label="Site" className="sw-corner sw-tl sw-on"><Link href="/" className="sw-text"><span aria-hidden>←</span> {site.name}</Link></nav>
      <div data-lenis-prevent className="sw-title-scroll sw-on">
        <motion.div className="sw-title-main" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.2, ease: drift }}>
          <h1 id="space-title">STARFALL</h1>
          <p className="sw-invite">A starship has crashed on another planet, under a black hole. Look around the ship and the seven sites near it. Each one shows a part of my work and life.</p>
          <div className="sw-start">
            <Btn disabled={loading} onClick={() => setState({ phase: 'play', view: 'tour', stop: 'crash', music: sound })} className="sw-begin">{loading ? 'Loading…' : 'Look around'}</Btn>
            <Btn disabled={loading} onClick={() => setState({ phase: 'crash', music: sound })} className="sw-text">Watch the landing first</Btn>
            <Btn role="switch" aria-checked={sound} onClick={() => setSound((v) => !v)} className="sw-text sw-switch"><i aria-hidden />Sound {sound ? 'on' : 'off'}</Btn>
          </div>
        </motion.div>
        <div className="sw-title-side">
          {/* a full page load on purpose: ?plan is read once, when the page starts */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/space/?plan" className="sw-text">Read it as a page instead</a>
        </div>
      </div>
    </motion.section>
  );
}
