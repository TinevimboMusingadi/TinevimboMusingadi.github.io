import { sites, siteToWorld, PAD_R, SHIP, type SiteId } from '../world';

const trench = Array.from({ length: 24 }, (_, i) => { const z = -16 - i * 3.8; return `${i ? 'L' : 'M'}${(-Math.sin(z * 0.03) * 3).toFixed(1)} ${z.toFixed(1)}`; }).join(' ');

/** The crash site from above, in metres: the ship at the centre, the scar it cut on the way in, and the seven sites. No hooks, so it also renders on the server. */
export default function StarChart({ found, here, onPick, children }: { found?: ReadonlySet<string>; here?: string; onPick?: (id: SiteId) => void; children?: React.ReactNode }) {
  return (
    <svg viewBox="-100 -92 200 188" aria-hidden className="sw-chart">
      {[40, 80].map((r) => <g key={r}><circle r={r} className="sw-chart-ring" /><text x={r * 0.71 + 1.5} y={-r * 0.71 - 1.5} className="sw-chart-dist">{r} m</text></g>)}
      <path d="M0 -90 V-86 M0 86 V90 M-98 0 H-92 M92 0 H98" className="sw-chart-ring" />
      <path d={trench} className="sw-chart-scar" />
      <circle r={SHIP.R} className="sw-chart-ship" />
      <path d={`M-2 ${SHIP.R} L-1.6 ${SHIP.RAMP_END} H1.6 L2 ${SHIP.R}`} className="sw-chart-ship" />
      {sites.map((s) => {
        const seen = !found || found.has(s.id), door = siteToWorld(s, 0, PAD_R), k = SHIP.RAMP_END / Math.hypot(s.x, s.z);
        return (
          <g key={s.id} onClick={onPick && (() => onPick(s.id))} className={onPick ? 'sw-chart-pick' : undefined}>
            <path d={`M${s.x * k} ${s.z * k} L${door.x} ${door.z}`} stroke={s.color} className="sw-chart-way" />
            <circle cx={s.x} cy={s.z} r={PAD_R} fill={s.color} fillOpacity={here === s.id ? 0.28 : 0.05} stroke={s.color} className="sw-chart-pad" strokeDasharray={seen ? undefined : '1.5 2.5'} />
            {seen && <circle cx={s.x} cy={s.z} r="2.4" fill={s.color} />}
            <text x={s.x} y={s.z + PAD_R + 6.5} textAnchor="middle" className="sw-chart-name">{s.name}</text>
          </g>
        );
      })}
      {children}
    </svg>
  );
}
