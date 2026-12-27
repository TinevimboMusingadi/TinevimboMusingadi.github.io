'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { stops, type Place } from '../world';
import { activateFocused, getState, onCue, pose, setState, usables, useSpace } from '../store';
import Compass from './Compass';
import { Btn, drift, Key, placeInfo, useCoarse } from './kit';
import MissionLog from './MissionLog';
import ReadingPanel from './ReadingPanel';
import { entry, gravityText, GROUND } from './telemetry';
import TitleScreen, { Controls } from './TitleScreen';
import TouchPad from './TouchPad';

const toSurface = () => setState({ phase: 'play' });
const flipView = () => setState({ view: getState().view === 'orbit' ? 'tour' : 'orbit' });
const step = (by: number) => setState({ stop: stops[(stops.indexOf(getState().stop) + by + stops.length) % stops.length] });
const walkOrTour = () => { const s = getState(); if (s.view === 'walk') setState({ view: 'tour', stop: s.place === 'wilds' ? 'crash' : s.place }); else setState({ view: 'walk', travel: s.stop }); };

export default function Hud({ loading }: { loading: boolean }) {
  const phase = useSpace((s) => s.phase);
  const [log, setLog] = useState(false), [help, setHelp] = useState(false);
  const ui = useRef({ log, help });
  useEffect(() => { ui.current = { log, help }; });

  // The written version stays in the page underneath; keep Tab and screen readers out of it while the world covers it.
  useEffect(() => {
    const plan = document.getElementById('space-plan');
    plan?.setAttribute('inert', '');
    return () => plan?.removeAttribute('inert');
  }, []);

  // One listener for every shortcut. Capture + stopImmediatePropagation, so the key that opens a dialog can't also close it.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const s = getState();
      if (s.phase === 'title' || s.panel || ui.current.log || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target instanceof HTMLElement ? e.target : null;
      if (t?.closest('input, textarea, select')) return;
      const k = e.key.toLowerCase();
      if (s.phase === 'crash') { if (k !== 'escape') return; toSurface(); }
      else if (k === 'e') { if (!e.repeat) activateFocused(); }
      else if (k === 'm') { if (!e.repeat) { setHelp(false); setLog(true); } }
      else if (k === 'h' || k === '?') { if (!e.repeat) setHelp((h) => !h); }
      else if (k === 'v') { if (!e.repeat) flipView(); }
      else if (k === 'escape' && ui.current.help) setHelp(false);
      else if (s.view === 'tour' && (k === 'arrowleft' || k === 'arrowright')) { if (!e.repeat) step(k === 'arrowleft' ? -1 : 1); }
      else if (k === 'escape' && s.view === 'orbit') setState({ view: 'tour' });
      else return;
      e.preventDefault(); e.stopImmediatePropagation();
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-world sw-hud">
        <AnimatePresence>
          {phase === 'title' && <TitleScreen key="title" loading={loading} />}
          {phase === 'crash' && <Descent key="crash" />}
          {phase === 'play' && <Surface key="play" log={log} setLog={setLog} help={help} setHelp={setHelp} />}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

/** The crash film: two bars, four numbers, one line. Everything dies at the moment of impact. */
function Descent() {
  const nums = useRef<HTMLDListElement>(null), call = useRef<HTMLParagraphElement>(null);
  const [lost, setLost] = useState(false);
  useEffect(() => onCue((c, k) => { if (c === 'impact' && k >= GROUND) setLost(true); }), []);
  useEffect(() => {
    if (lost) return;
    let id = 0, t = 0, last = 0, said = '';
    const draw = (now: number) => {
      id = requestAnimationFrame(draw);
      if (!last) last = now;
      if (now - last < 64) return;
      t += Math.min(0.25, (now - last) / 1000); last = now; // a hidden tab pauses the fall, as it pauses the film
      const e = entry(t), out = nums.current?.querySelectorAll('dd');
      if (out) [`${e.km.toFixed(e.km < 10 ? 2 : 1)} km`, `${Math.round(e.v)} m/s`, `${e.load.toFixed(1)} g`, `${Math.round(e.heat * 100)}%`].forEach((v, i) => { out[i].textContent = v; });
      if (e.call !== said && call.current) { said = e.call; call.current.textContent = said; }
    };
    id = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(id);
  }, [lost]);
  return (
    <motion.div className="sw-layer sw-film" exit={{ opacity: 0 }} transition={{ duration: 0.9 }} data-lost={lost || undefined}>
      <motion.div className="sw-bar" initial={{ y: '-100%' }} animate={{ y: 0 }} exit={{ y: '-100%' }} transition={{ duration: 1, ease: drift }} />
      <motion.div className="sw-bar" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ duration: 1, ease: drift }}>
        <dl ref={nums} aria-hidden>{['Altitude', 'Speed', 'Load', 'Heating'].map((n) => <div key={n}><dt>{n}</dt><dd /></div>)}</dl>
        {lost ? <p>Down. Hull open, one life sign</p> : <p ref={call} />}
        <Btn onClick={toSurface} className="sw-text sw-on"><span className="sw-fine"><Key>Esc</Key></span>Skip</Btn>
      </motion.div>
    </motion.div>
  );
}

function Surface({ log, setLog, help, setHelp }: { log: boolean; setLog: (v: boolean) => void; help: boolean; setHelp: (f: (v: boolean) => boolean) => void }) {
  const reading = useSpace((s) => s.panel !== null), view = useSpace((s) => s.view), music = useSpace((s) => s.music);
  const clear = !reading && !log, orbit = view === 'orbit', walk = view === 'walk';
  return (
    <motion.div className="sw-layer sw-surface" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.4 }}>
      {/* the rim of the visor */}
      {walk && <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="sw-rim"><path d="M2.2 20 Q.6 50 2.2 80" /><path d="M97.8 20 Q99.4 50 97.8 80" /><path className="sw-ember" d="M2.2 80 Q2.7 88 4.6 94" /><path className="sw-ember" d="M97.8 80 Q97.3 88 95.4 94" /></svg>}

      {walk && <Compass />}
      <nav aria-label="Site" className="sw-corner sw-tl"><Link href="/" className="sw-text sw-on"><span aria-hidden>←</span> <span>Back<span className="sw-long"> to the site</span></span></Link></nav>
      <div className="sw-corner sw-tr">
        <Btn onClick={walkOrTour} className="sw-label sw-on">{walk ? 'Back to the tour' : 'Walk around'}</Btn>
        <Icon label="Places" k="M" expanded={log} onClick={() => { setHelp(() => false); setLog(true); }}><circle cx="13" cy="13" r="8.5" /><path d="M13 2 V7 M13 19 V24 M2 13 H7 M19 13 H24" /><circle cx="13" cy="13" r="1" /></Icon>
        <Icon label={orbit ? 'Back to the tour' : 'View from above'} k="V" pressed={orbit} onClick={flipView}><circle cx="13" cy="13" r="5" /><ellipse cx="13" cy="13" rx="11.5" ry="4" transform="rotate(-24 13 13)" /></Icon>
        <Icon label="Sound" pressed={music} onClick={() => setState({ music: !music })}>{music ? <path d="M3 11 V15 M8 7 V19 M13 3 V23 M18 8 V18 M23 11 V15" /> : <path d="M3 13 H23" />}</Icon>
        <Icon label="Controls" k="H" expanded={help} onClick={() => setHelp((h) => !h)}><path d="M9 9.5 C 9 4.8, 17 4.8, 17 9.5 C 17 12.6, 13 12.6, 13 16 M13 20 v.6" /></Icon>
        <AnimatePresence>
          {help && <motion.div key="help" role="region" aria-label="Controls" className="sw-help" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}><Controls />{/* a full page load on purpose: ?plan is read once */}<a href="/space/?plan#credits" className="sw-text">Picture and model credits</a></motion.div>}
        </AnimatePresence>
      </div>

      {walk && <Arrival quiet={!clear} />}
      {view === 'tour' && <Tour hidden={!clear} />}
      {clear && walk && <Readouts />}
      {clear && view !== 'tour' && <Prompt orbit={orbit} />}
      {clear && walk && <TouchPad />}
      <AnimatePresence>{log && <MissionLog key="log" onClose={() => setLog(false)} />}</AnimatePresence>
      <ReadingPanel />
    </motion.div>
  );
}

function Icon({ label, k, onClick, pressed, expanded, children }: { label: string; k?: string; onClick: () => void; pressed?: boolean; expanded?: boolean; children: ReactNode }) {
  return (
    <Btn aria-label={label} title={k ? `${label} (${k})` : label} aria-pressed={pressed} aria-expanded={expanded} aria-keyshortcuts={k} onClick={onClick} className="sw-icon sw-on">
      <svg aria-hidden width="26" height="26" viewBox="0 0 26 26">{children}</svg>
    </Btn>
  );
}

/** The tour's caption: where this is, what there is to open, and the way to the next place. */
function Tour({ hidden }: { hidden: boolean }) {
  const stop = useSpace((s) => s.stop), focus = useSpace((s) => s.focus?.id);
  const [things, setThings] = useState<{ id: string; label: string }[]>([]);
  useEffect(() => { setThings([...usables.values()].filter((u) => u.id.startsWith(`${stop}/`) && !u.id.startsWith('ship/star-')).map(({ id, label }) => ({ id, label }))); }, [stop]);
  const [all, setAll] = useState(false);
  useEffect(() => setAll(false), [stop]);
  const was = useRef(stop), dark = (stop === 'ship') !== (was.current === 'ship') ? stop : null;
  useEffect(() => { was.current = stop; }, [stop]);
  const p = placeInfo(stop);
  return (
    <>
      {dark && <motion.div key={dark} aria-hidden className="sw-cut" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.9 }} />}
      {!hidden && (
        <section aria-label="Tour" className="sw-tour" style={{ ['--place' as string]: p.color }}>
          <div>
            <div role="status"><h2>{p.name}</h2><p className="sw-tour-blurb">{p.blurb}</p></div>
            {things.length > 0 && <div className="sw-things sw-on">{(all || things.length <= 6 ? things : things.slice(0, 5)).map((t) => <Btn key={t.id} data-on={focus === t.id || undefined} onClick={() => usables.get(t.id)?.activate()} className="sw-thing">{t.label}</Btn>)}{!all && things.length > 6 && <Btn onClick={() => setAll(true)} className="sw-thing">{things.length - 5} more</Btn>}</div>}
          </div>
          <div className="sw-steps sw-on">
            <Btn aria-label="Previous place" onClick={() => step(-1)} className="sw-step"><svg aria-hidden width="22" height="22" viewBox="0 0 22 22"><path d="M13.5 4.5 L7 11 L13.5 17.5" /></svg></Btn>
            <span>{stops.indexOf(stop) + 1} of {stops.length}</span>
            <Btn aria-label="Next place" onClick={() => step(1)} className="sw-step"><svg aria-hidden width="22" height="22" viewBox="0 0 22 22"><path d="M8.5 4.5 L15 11 L8.5 17.5" /></svg></Btn>
          </div>
        </section>
      )}
    </>
  );
}

/** Names a place in large letters on arrival, then leaves the view alone. Open ground is only named quietly, for screen readers. */
function Arrival({ quiet }: { quiet: boolean }) {
  const place = useSpace((s) => s.place);
  const [shown, setShown] = useState<Place>(place), [big, setBig] = useState(true);
  useEffect(() => {
    if (place === shown) return;
    const t = setTimeout(() => { setShown(place); setBig(true); }, 350); // walking along an edge shouldn't flicker
    return () => clearTimeout(t);
  }, [place, shown]);
  useEffect(() => {
    if (!big) return;
    const t = setTimeout(() => setBig(false), 3400);
    return () => clearTimeout(t);
  }, [big, shown]);
  const p = placeInfo(shown);
  return (
    <>
      <p role="status" className="sr-only">{p.name}</p>
      <div aria-hidden className="sw-arrival">
        <AnimatePresence mode="wait">
          {big && !quiet && shown !== 'wilds' && (
            <motion.div key={shown} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.7 }} style={{ ['--place' as string]: p.color }}>
              <motion.p className="sw-arrival-name" initial={{ letterSpacing: '0.32em' }} animate={{ letterSpacing: '0.08em' }} transition={{ duration: 1.5, ease: drift }}>{p.name}</motion.p>
              <motion.i initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1.4, ease: drift }} />
              <p className="sw-arrival-blurb">{p.blurb}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}

/** Real numbers from the player: speed over ground and height of the boots above the ship's resting level. */
function Readouts() {
  const speed = useRef<HTMLElement>(null), alt = useRef<HTMLElement>(null);
  useEffect(() => {
    const put = (el: HTMLElement | null, v: string) => { if (el && el.textContent !== v) el.textContent = v; };
    const tick = () => {
      put(speed.current, `${Math.hypot(pose.vx, pose.vz).toFixed(1)} m/s`);
      const y = Math.round(pose.y * 10) / 10;
      put(alt.current, `${y < 0 ? '−' : '+'}${Math.abs(y).toFixed(1)} m`);
    };
    tick();
    const id = setInterval(tick, 66);
    return () => clearInterval(id);
  }, []);
  return (
    <dl aria-hidden className="sw-readouts">
      <div><dt>Speed</dt><dd ref={speed} /></div>
      <div><dt>Altitude</dt><dd ref={alt} /></div>
      <div><dt>Gravity</dt><dd>{gravityText}</dd></div>
    </dl>
  );
}

/** What E would do right now. On touch it is a button above the jump key, clear of the stick. */
function Prompt({ orbit }: { orbit: boolean }) {
  const focus = useSpace((s) => s.focus), carrying = useSpace((s) => s.carrying), coarse = useCoarse();
  const act = orbit ? { id: 'orbit', label: 'Back to the tour', key: 'V', run: flipView } : focus && { id: focus.id, label: focus.label, key: 'E', run: activateFocused };
  return (
    <div className="sw-prompt" data-coarse={coarse || undefined}>
      <span role="status" className="sr-only">{act ? `${act.label}${coarse ? '' : `, press ${act.key}`}` : ''}</span>
      {carrying && !act && <p className="sw-carry">Carrying {carrying}</p>}
      <AnimatePresence mode="wait">
        {act && (
          <motion.div key={act.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
            <Btn aria-keyshortcuts={act.key} onClick={act.run} className="sw-act sw-on">{!coarse && <Key>{act.key}</Key>}<span>{act.label}</span></Btn>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
