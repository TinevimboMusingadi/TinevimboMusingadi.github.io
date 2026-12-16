'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { gsap } from 'gsap';

export interface District {
  href: string;
  name: string;
  latin: string;
  note: string;
  external?: boolean;
}

const C = 300; // centre
const R = 250; // outer wall
const r0 = 70; // inner piazza

function sector(i: number, n: number, rIn: number, rOut: number) {
  const a0 = (i / n) * Math.PI * 2 - Math.PI / 2 + 0.012;
  const a1 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2 - 0.012;
  const p = (r: number, a: number) => `${(C + r * Math.cos(a)).toFixed(1)},${(C + r * Math.sin(a)).toFixed(1)}`;
  return `M${p(rIn, a0)} L${p(rOut, a0)} A${rOut},${rOut} 0 0 1 ${p(rOut, a1)} L${p(rIn, a1)} A${rIn},${rIn} 0 0 0 ${p(rIn, a0)} Z`;
}

function labelPos(i: number, n: number, r: number) {
  const a = ((i + 0.5) / n) * Math.PI * 2 - Math.PI / 2;
  return { x: C + r * Math.cos(a), y: C + r * Math.sin(a), a };
}

// little buildings scattered in each district, deterministic
function blocks(i: number, n: number) {
  const out: string[] = [];
  let s = i * 97 + 13;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let k = 0; k < 9; k++) {
    const a = ((i + 0.12 + rnd() * 0.76) / n) * Math.PI * 2 - Math.PI / 2;
    const rr = r0 + 30 + rnd() * (R - r0 - 60);
    const x = C + rr * Math.cos(a), y = C + rr * Math.sin(a);
    const w = 6 + rnd() * 10, h = 5 + rnd() * 8;
    out.push(`M${(x - w / 2).toFixed(1)},${(y - h / 2).toFixed(1)} h${w.toFixed(1)} v${h.toFixed(1)} h${(-w).toFixed(1)} Z`);
  }
  return out.join(' ');
}

export default function ExploreMap({ districts }: { districts: District[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const n = districts.length;
  const active = hover !== null ? districts[hover] : null;

  useEffect(() => {
    const el = svg.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const strokes = el.querySelectorAll<SVGGeometryElement>('.draw');
    strokes.forEach((p) => {
      const len = Math.ceil(p.getTotalLength());
      p.style.strokeDasharray = `${len}`;
      p.style.strokeDashoffset = `${len}`;
    });
    const tl = gsap.timeline({ delay: 0.5 });
    tl.to(strokes, { strokeDashoffset: 0, duration: 2.2, ease: 'power2.inOut', stagger: 0.015 });
    tl.from(el.querySelectorAll('.lbl'), { opacity: 0, y: 6, stagger: 0.06, duration: 0.6 }, '-=1');
    return () => { tl.kill(); };
  }, []);

  return (
    <div className="grid items-center gap-10 lg:grid-cols-[1.25fr_1fr]">
      <div className="relative mx-auto w-full max-w-[640px]">
        <svg ref={svg} viewBox="0 0 600 600" className="w-full" role="group" aria-label="Map of the codex: choose a district">
          {/* wind rose rays */}
          {Array.from({ length: 16 }).map((_, k) => {
            const a = (k / 16) * Math.PI * 2;
            return <path key={k} className="draw ink-stroke ink-faint" d={`M${C},${C} L${C + 295 * Math.cos(a)},${C + 295 * Math.sin(a)}`} />;
          })}
          <circle className="draw ink-stroke" cx={C} cy={C} r={R + 14} />
          <circle className="draw ink-stroke" cx={C} cy={C} r={R} style={{ strokeWidth: 2 }} />
          <circle className="draw ink-stroke ink-faint" cx={C} cy={C} r={(R + r0) / 2 + 20} />
          {/* river through the city */}
          <path className="draw ink-stroke ink-chalk" d="M40 380 C 160 330, 220 420, 300 380 S 460 300, 570 330" style={{ opacity: 0.55 }} />
          <path className="draw ink-stroke ink-chalk" d="M40 392 C 160 342, 220 432, 300 392 S 460 312, 570 342" style={{ opacity: 0.35 }} />

          {districts.map((d, i) => {
            const lp = labelPos(i, n, (R + r0) / 2 + 8);
            const isOn = hover === i;
            const inner = (
              <g
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
              >
                <path
                  d={sector(i, n, r0, R)}
                  className="draw ink-stroke transition-all duration-500"
                  style={{ fill: isOn ? 'rgba(181,67,42,0.14)' : 'rgba(59,42,26,0.015)', stroke: isOn ? '#b5432a' : undefined }}
                />
                <path d={blocks(i, n)} className="draw ink-stroke ink-faint" style={{ fill: 'rgba(59,42,26,0.05)' }} />
                <text
                  x={lp.x}
                  y={lp.y}
                  textAnchor="middle"
                  className="lbl"
                  style={{ font: `600 ${isOn ? 19 : 17}px var(--font-cormorant)`, fill: isOn ? '#b5432a' : '#3b2a1a', transition: 'all .4s' }}
                >
                  {d.name}
                </text>
                <text x={lp.x} y={lp.y + 16} textAnchor="middle" className="lbl" style={{ font: 'italic 11px var(--font-garamond)', fill: '#6b5640' }}>
                  {d.latin}
                </text>
              </g>
            );
            return d.external ? (
              <a key={d.href} href={d.href} aria-label={`${d.name}: ${d.note}`}>{inner}</a>
            ) : (
              <Link key={d.href} href={d.href} aria-label={`${d.name}: ${d.note}`}>{inner}</Link>
            );
          })}

          {/* piazza */}
          <circle className="draw ink-stroke" cx={C} cy={C} r={r0} style={{ fill: 'rgba(243,233,210,0.9)' }} />
          <text x={C} y={C - 6} textAnchor="middle" className="lbl" style={{ font: 'italic 600 20px var(--font-cormorant)', fill: '#b5432a' }}>Piazza</text>
          <text x={C} y={C + 14} textAnchor="middle" className="lbl" style={{ font: '13px var(--font-caveat)', fill: '#6b5640' }}>you are here</text>
          {/* compass */}
          <g transform="translate(548 60)" className="lbl">
            <path d="M0 -26 L6 0 L0 26 L-6 0 Z" className="ink-stroke" style={{ fill: 'rgba(181,67,42,0.25)' }} />
            <text y="-32" textAnchor="middle" style={{ font: '600 12px var(--font-cormorant)', fill: '#3b2a1a' }}>N</text>
          </g>
        </svg>
      </div>

      <div className="min-h-[220px]" aria-live="polite">
        {active ? (
          <div key={active.href}>
            <p className="font-hand text-2xl text-chalk">{active.latin}</p>
            <h2 className="font-display text-5xl font-semibold leading-tight">{active.name}</h2>
            <p className="mt-4 text-lg text-ink-soft">{active.note}</p>
            <p className="mt-6 smallcaps text-sm text-ink-faint">click to enter</p>
          </div>
        ) : (
          <div>
            <p className="font-hand text-2xl text-chalk">Mappa della città</p>
            <h2 className="font-display text-5xl font-semibold leading-tight">Every part of my life is a district.</h2>
            <p className="mt-4 text-lg text-ink-soft">Hover over the map to read each district’s plaque, or pick one from the list.</p>
          </div>
        )}
        <ul className="mt-10 grid grid-cols-2 gap-x-6 gap-y-2">
          {districts.map((d, i) => (
            <li key={d.href}>
              {d.external ? (
                <a href={d.href} className="ink-link" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>{d.name} →</a>
              ) : (
                <Link href={d.href} className="ink-link" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>{d.name} →</Link>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
