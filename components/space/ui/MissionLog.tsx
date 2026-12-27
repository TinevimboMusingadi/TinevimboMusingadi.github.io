'use client';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { sites, stops } from '../world';
import { getState, pose, setState, useSpace, type Stop } from '../store';
import { Btn, CloseButton, drift, places, useDialog } from './kit';
import StarChart from './StarChart';

const order: readonly Stop[] = stops;
const rows = order.map((id) => places.find((p) => p.id === id)!);

export default function MissionLog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null), arrow = useRef<SVGGElement>(null);
  const found = useSpace((s) => s.found), place = useSpace((s) => s.place);
  const [at] = useState(() => ({ x: pose.x, z: pose.z })); // the visitor stands still while the log is open
  useDialog(ref, 'm', onClose);
  useEffect(() => { arrow.current?.setAttribute('transform', `translate(${pose.x} ${pose.z}) rotate(${(-pose.yaw * 180) / Math.PI})`); }, []);
  const go = (id: Stop) => { setState(getState().view === 'walk' ? { travel: id } : { view: 'tour', stop: id }); onClose(); };
  const dist = (id: Stop) => { const s = sites.find((x) => x.id === id); return Math.round(Math.hypot((s?.x ?? 0) - at.x, (s?.z ?? 0) - at.z)); };
  const n = sites.filter((s) => found.has(s.id)).length;
  return (
    <motion.div ref={ref} role="dialog" aria-modal="true" aria-labelledby="space-log-title" tabIndex={-1} className="sw-layer sw-on sw-log"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease: drift }}>
      <header>
        <h2 id="space-log-title">Places</h2>
        <p>{n === sites.length ? 'You have seen all seven sites' : `${n} of ${sites.length} sites seen`}</p>
        <CloseButton onClick={onClose} label="Close the list of places" k="M" />
      </header>
      <div data-lenis-prevent className="sw-log-body">
        <div className="sw-log-chart">
          <StarChart found={found} here={place} onPick={go}><g ref={arrow}><path d="M0 -6 L4 5 L0 2.6 L-4 5 Z" className="sw-chart-you" /></g></StarChart>
        </div>
        <ul>
          {rows.map((p) => {
            const seen = found.has(p.id), here = p.id === place;
            return (
              <li key={p.id}>
                <Btn onClick={() => go(p.id as Stop)} aria-current={here ? 'location' : undefined} className="sw-row" style={{ ['--place' as string]: p.color }}>
                  <i aria-hidden data-seen={seen || undefined} />
                  <span className="sw-row-name">{p.name}</span>
                  <span className="sw-row-state">{here ? 'You are here' : <>{seen ? 'Seen' : 'Not seen yet'}{p.id !== 'crash' && ` · ${dist(p.id as Stop)} m`}</>}</span>
                  <span className="sw-row-blurb">{p.blurb}</span>
                  <span className="sr-only">. Travel there</span>
                </Btn>
              </li>
            );
          })}
        </ul>
      </div>
    </motion.div>
  );
}
