// Leonardo-style "inventions", drawn as SVG line art. viewBox is 0 0 240 180.
// Classes: ink-stroke (main line), ink-chalk (red chalk accent), ink-faint (construction lines).
import type { SketchId } from '@/content/projects';
import type { ReactNode } from 'react';

function gearPath(cx: number, cy: number, r: number, teeth: number, depth = 5) {
  const pts: string[] = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const seq = [
      [r - depth, a],
      [r - depth, a + step * 0.18],
      [r, a + step * 0.3],
      [r, a + step * 0.62],
      [r - depth, a + step * 0.74],
    ];
    for (const [rr, aa] of seq) pts.push(`${(cx + rr * Math.cos(aa)).toFixed(1)},${(cy + rr * Math.sin(aa)).toFixed(1)}`);
  }
  return `M${pts.join(' L')} Z`;
}

/** 45° hatching clipped to a rectangle, like Leonardo's left-handed shading. */
function hatch(x: number, y: number, w: number, h: number, gap = 5) {
  const lines: string[] = [];
  for (let i = -h; i < w; i += gap) {
    const t0 = Math.max(0, -i / h);
    const t1 = Math.min(1, (w - i) / h);
    if (t0 >= t1) continue;
    const p = (t: number) => `${(x + i + h * t).toFixed(1)},${(y + h - h * t).toFixed(1)}`;
    lines.push(`M${p(t0)} L${p(t1)}`);
  }
  return lines.join(' ');
}

const Faint = ({ d }: { d: string }) => <path className="ink-stroke ink-faint" d={d} />;
const Ink = ({ d, chalk }: { d: string; chalk?: boolean }) => <path className={`ink-stroke${chalk ? ' ink-chalk' : ''}`} d={d} />;

const sketches: Record<SketchId, ReactNode> = {
  // Balance: fast vs slow thinking
  scales: (
    <g>
      <Faint d="M120 20 V160 M40 60 H200" />
      <circle className="ink-stroke ink-faint" cx="120" cy="60" r="70" />
      <Ink d="M120 30 V150 M95 150 H145 M105 150 L120 132 L135 150" />
      <Ink d="M58 52 L182 68" />
      <Ink d="M58 52 L40 96 M58 52 L76 96 M30 96 Q58 116 86 96 Z" />
      <Ink d="M182 68 L164 112 M182 68 L200 112 M154 112 Q182 132 210 112 Z" />
      <Ink chalk d="M48 92 l6 -10 l6 10 l6 -10 l6 10" />
      <Ink chalk d="M166 108 c4 -8 8 -8 12 0 s8 8 12 0 s8 -8 12 0" />
      <circle className="ink-stroke ink-chalk" cx="120" cy="30" r="4" />
      <Faint d={hatch(98, 136, 44, 14, 4)} />
    </g>
  ),
  // Magnifying lens over a neuron
  lens: (
    <g>
      <Faint d="M20 150 L220 30" />
      {[40, 80, 120, 160, 200].map((x, i) => (
        <circle key={x} className="ink-stroke ink-faint" cx={x} cy={i % 2 ? 60 : 120} r="5" />
      ))}
      <Faint d="M40 120 L80 60 L120 120 L160 60 L200 120 M40 120 L120 120 M80 60 L160 60" />
      <circle className="ink-stroke" cx="110" cy="85" r="42" />
      <circle className="ink-stroke ink-faint" cx="110" cy="85" r="36" />
      <Ink d="M140 115 L188 162 M146 110 L194 156" />
      <Ink d="M188 162 Q196 168 200 160 L194 156" />
      <circle className="ink-stroke ink-chalk" cx="110" cy="85" r="9" />
      <Ink chalk d="M110 76 V64 M118 90 L128 98 M101 90 L92 100 M110 94 V106" />
      <Faint d="M84 66 q8 -10 20 -10" />
    </g>
  ),
  // TPU pod as an architectural cross-section
  tpu: (
    <g>
      <Faint d="M20 160 H220 M30 20 V160 M210 20 V160" />
      <Ink d="M50 150 V50 L120 22 L190 50 V150 Z" />
      <Ink d="M50 50 H190" />
      {[0, 1, 2, 3].map((r) =>
        [0, 1, 2, 3].map((c) => (
          <rect key={`${r}${c}`} className="ink-stroke" x={62 + c * 31} y={60 + r * 22} width="22" height="14" rx="1" />
        )),
      )}
      <Faint d={hatch(52, 52, 136, 6, 4)} />
      <Ink chalk d="M73 67 H186 M73 89 H186 M73 111 H186 M73 133 H186" />
      <Ink d="M120 22 V8 M112 8 H128" />
      <Faint d="M40 150 l-12 10 M200 150 l12 10" />
      <text x="62" y="172" className="fill-ink-soft" style={{ font: '10px var(--font-hand)' }}>v6e-64 · 4×4 torus</text>
    </g>
  ),
  // Speculative decoding: a branching river of tokens
  river: (
    <g>
      <Faint d="M20 90 H220" />
      <Ink d="M20 90 C60 90 70 90 90 90" />
      <Ink d="M90 90 C110 90 120 50 150 45 C170 42 190 40 220 40" />
      <Ink d="M90 90 C120 90 130 90 220 90" />
      <Ink d="M90 90 C110 90 120 130 150 135 C170 138 190 140 220 140" />
      <Faint d="M150 45 C165 30 190 25 220 22 M150 135 C165 150 190 155 220 160" />
      {[90, 120, 150, 180].map((x) => (
        <circle key={x} className="ink-stroke" cx={x} cy="90" r="4" />
      ))}
      <circle className="ink-stroke ink-chalk" cx="150" cy="45" r="4" />
      <circle className="ink-stroke ink-chalk" cx="180" cy="41" r="4" />
      <Ink chalk d="M190 84 l6 6 l12 -14" />
      <Faint d="M30 100 q10 6 20 0 q10 -6 20 0 M30 80 q10 -6 20 0 q10 6 20 0" />
    </g>
  ),
  // Clockwork automaton: an agent
  automaton: (
    <g>
      <circle className="ink-stroke ink-faint" cx="120" cy="90" r="78" />
      <Ink d="M100 30 h40 v32 h-40 Z" />
      <circle className="ink-stroke ink-chalk" cx="112" cy="44" r="4" />
      <circle className="ink-stroke ink-chalk" cx="128" cy="44" r="4" />
      <Ink d="M110 54 h20 M120 62 v8" />
      <Ink d="M92 70 h56 v52 h-56 Z" />
      <path className="ink-stroke" d={gearPath(120, 96, 16, 12, 4)} />
      <circle className="ink-stroke" cx="120" cy="96" r="5" />
      <Ink d="M92 76 L66 104 L74 126 M148 76 L174 104 L166 126" />
      <Ink d="M104 122 L98 162 M136 122 L142 162 M90 162 h16 M134 162 h16" />
      <Ink d="M120 30 V16 M112 16 q8 -10 16 0" />
      <Faint d="M60 140 q60 30 120 0" />
    </g>
  ),
  // Ledger with sandboxed maths (Keeper)
  ledger: (
    <g>
      <Ink d="M30 40 Q75 30 120 44 Q165 30 210 40 V150 Q165 140 120 154 Q75 140 30 150 Z" />
      <Ink d="M120 44 V154" />
      {[60, 76, 92, 108, 124].map((y) => (
        <g key={y}>
          <Faint d={`M42 ${y} Q78 ${y - 6} 110 ${y + 2}`} />
          <Faint d={`M130 ${y + 2} Q162 ${y - 6} 198 ${y}`} />
        </g>
      ))}
      <Ink chalk d="M140 66 h10 M145 61 v10 M160 66 h12 M140 90 h32 M140 98 h32" />
      <Ink d="M48 66 h14 M48 82 h22 M48 98 h10" />
      <Ink chalk d="M84 112 l6 6 l14 -16" />
      <path className="ink-stroke" d={gearPath(188, 132, 14, 10, 4)} />
      <circle className="ink-stroke" cx="188" cy="132" r="4" />
    </g>
  ),
  // Flood tower: the first invention
  flood: (
    <g>
      <Faint d="M10 150 H230" />
      <Ink d="M20 140 q15 -8 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0" chalk />
      <Ink d="M20 152 q15 -8 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0" />
      <Ink d="M100 150 L110 50 H130 L140 150 M104 110 H136 M107 80 H133" />
      <Ink d="M104 110 L133 80 M136 110 L107 80" />
      <Ink d="M120 50 V28" />
      <Ink chalk d="M108 22 q12 -10 24 0 M100 16 q20 -18 40 0 M92 10 q28 -24 56 0" />
      <rect className="ink-stroke" x="112" y="56" width="16" height="12" />
      <Faint d="M60 150 V60 M56 60 H64 M56 80 H64 M56 100 H64 M56 120 H64" />
    </g>
  ),
  // Orbit / spacetime (physics)
  orbit: (
    <g>
      <ellipse className="ink-stroke ink-faint" cx="120" cy="90" rx="100" ry="34" />
      <ellipse className="ink-stroke" cx="120" cy="90" rx="74" ry="24" />
      <ellipse className="ink-stroke ink-faint" cx="120" cy="90" rx="46" ry="14" />
      <circle className="ink-stroke" cx="120" cy="90" r="16" />
      <Faint d={hatch(106, 78, 26, 24, 3.5)} />
      <circle className="ink-stroke ink-chalk" cx="190" cy="98" r="5" />
      <Ink chalk d="M120 30 V50 M114 36 L120 30 L126 36" />
      <Ink d="M40 150 q40 -20 80 0 t80 0" />
      <Faint d="M20 20 l200 140 M220 20 L20 160" />
      <text x="150" y="30" className="fill-ink-soft" style={{ font: '11px var(--font-hand)' }}>t → a(t)?</text>
    </g>
  ),
  // Eye: vision-language
  eye: (
    <g>
      <Ink d="M20 90 Q120 10 220 90 Q120 170 20 90 Z" />
      <circle className="ink-stroke" cx="120" cy="90" r="36" />
      <circle className="ink-stroke ink-chalk" cx="120" cy="90" r="14" />
      {Array.from({ length: 18 }).map((_, i) => {
        const a = (i / 18) * Math.PI * 2;
        return <Faint key={i} d={`M${120 + 16 * Math.cos(a)},${90 + 16 * Math.sin(a)} L${120 + 34 * Math.cos(a)},${90 + 34 * Math.sin(a)}`} />;
      })}
      <Faint d="M120 10 V170 M10 90 H230" />
      <Ink d="M128 82 q4 -4 8 0" />
    </g>
  ),
  // Gear train: a neural net as machinery
  gears: (
    <g>
      <path className="ink-stroke" d={gearPath(80, 90, 40, 16, 6)} />
      <circle className="ink-stroke" cx="80" cy="90" r="10" />
      <circle className="ink-stroke ink-faint" cx="80" cy="90" r="26" />
      <path className="ink-stroke ink-chalk" d={gearPath(150, 66, 26, 11, 5)} />
      <circle className="ink-stroke" cx="150" cy="66" r="6" />
      <path className="ink-stroke" d={gearPath(166, 132, 22, 10, 5)} />
      <circle className="ink-stroke" cx="166" cy="132" r="5" />
      <Faint d="M80 90 L150 66 L166 132 Z" />
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2;
        return <Faint key={i} d={`M80 90 L${80 + 26 * Math.cos(a)},${90 + 26 * Math.sin(a)}`} />;
      })}
    </g>
  ),
  // Quill and page: writing, notes
  quill: (
    <g>
      <Ink d="M40 150 L40 40 Q90 30 140 40 L140 150 Q90 140 40 150 Z" />
      {[60, 75, 90, 105, 120].map((y) => (
        <Faint key={y} d={`M52 ${y} Q90 ${y - 5} 128 ${y}`} />
      ))}
      <Ink d="M120 140 L200 30 C215 40 212 60 196 70 L128 136 Z" />
      <Ink chalk d="M200 30 L140 118" />
      <Ink d="M120 140 l-6 10" />
      <Ink chalk d="M60 132 q10 -10 20 0 t20 0" />
    </g>
  ),
};

export function SketchArt({ id }: { id: SketchId }) {
  return <>{sketches[id]}</>;
}
