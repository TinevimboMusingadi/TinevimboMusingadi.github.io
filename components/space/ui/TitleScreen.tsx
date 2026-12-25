'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { site } from '@/content/site';
import { setState } from '../store';
import { Btn, drift, Key, useCoarse } from './kit';

export function Controls() {
  const coarse = useCoarse();
  const rows: [string[], string][] = coarse
    ? [[['Left stick'], 'walk'], [['Drag'], 'look around'], [['Jump'], 'leap'], [['Log'], 'travel to a site']]
    : [[['W', 'A', 'S', 'D'], 'walk'], [['Drag'], 'look, or ← → to turn'], [['Shift'], 'run'], [['Space'], 'jump'], [['E'], 'use, read, throw'], [['M'], 'mission log'], [['V'], 'view from orbit']];
  return (
    <dl className="sw-controls">
      {rows.map(([keys, does]) => <div key={does}><dt>{keys.map((k) => <Key key={k}>{k}</Key>)}</dt><dd>{does}</dd></div>)}
    </dl>
  );
}

/** Set straight over the live world. The one flourish is the ship's last trajectory, drawn from the top of the sky to the button that starts it. */
export default function TitleScreen({ loading }: { loading: boolean }) {
  const [sound, setSound] = useState(true);
  return (
    <motion.section aria-labelledby="space-title" exit={{ opacity: 0 }} transition={{ duration: 0.8 }} className="sw-layer sw-title">
      <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="sw-fall">
        <defs><linearGradient id="sw-fall-ink" x1="1" y1="0" x2="0" y2="1"><stop stopColor="#58e1ff" stopOpacity="0" /><stop offset=".45" stopColor="#58e1ff" stopOpacity=".7" /><stop offset="1" stopColor="#ff7a3c" /></linearGradient></defs>
        <motion.path d="M99 0 C 92 22, 78 41, 50 50" stroke="url(#sw-fall-ink)" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.6, ease: 'easeIn' }} />
      </svg>
      <div data-lenis-prevent className="sw-title-scroll sw-on">
        <motion.div className="sw-title-main" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.2, ease: drift }}>
          <p className="sw-owner">{site.name}</p>
          <h1 id="space-title" lang="sn">NYENYEDZI</h1>
          <p className="sw-meaning">star, in Shona</p>
          <p className="sw-invite">A ship is down, the air is thin, and seven lights are still burning out there. Come and see what they are.</p>
          <div className="sw-start">
            <Btn disabled={loading} onClick={() => setState({ phase: 'crash', music: sound })} className="sw-begin">{loading ? 'Finding the planet…' : 'Begin the descent'}</Btn>
            <Btn disabled={loading} onClick={() => setState({ phase: 'play', music: sound })} className="sw-text">Skip to the surface</Btn>
            <Btn role="switch" aria-checked={sound} onClick={() => setSound((v) => !v)} className="sw-text sw-switch"><i aria-hidden />Sound {sound ? 'on' : 'off'}</Btn>
          </div>
        </motion.div>
        <div className="sw-title-side">
          <Controls />
          {/* a full page load on purpose: ?plan is read once, when the page starts */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/space/?plan" className="sw-text">Read it as a page instead</a>
        </div>
      </div>
    </motion.section>
  );
}
