'use client';
import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';

export interface Line { text: string; size?: number; italic?: boolean; color?: string; font?: 'display' | 'body' | 'mono'; gap?: number }
const vars = { display: '--font-orbit', body: '--font-body', mono: '--font-jetbrains' };

/** Self-lit lettering drawn on a canvas, readable at night (no font downloads). background null = floating hologram text. `size` is relative: 1 = about a tenth of the panel height. Front faces +z. */
export default function Label({ width, height, lines, background = '#0a1022', ink = '#dff4ff', align = 'center', res = 256, ...rest }: {
  width: number; height: number; lines: Line[]; background?: string | null; ink?: string; align?: 'center' | 'left'; res?: number;
  position?: [number, number, number]; rotation?: [number, number, number];
}) {
  const [ready, setReady] = useState(false);
  useEffect(() => { let on = true; document.fonts.ready.then(() => on && setReady(true)); return () => { on = false; }; }, []);
  const key = JSON.stringify(lines);
  const tex = useMemo(() => {
    const W = Math.min(1024, Math.round(width * res)), H = Math.round(W * (height / width));
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d')!; const css = getComputedStyle(document.documentElement);
    if (background) { c.fillStyle = background; c.fillRect(0, 0, W, H); }
    const pad = W * 0.06; const unit = H / 10;
    const rows: { t: string; px: number; font: string; color: string; gap: number }[] = [];
    for (const l of JSON.parse(key) as Line[]) {
      const px = (l.size ?? 1) * unit; const fam = css.getPropertyValue(vars[l.font ?? 'body']) || 'system-ui';
      const font = `${l.italic ? 'italic ' : ''}${l.font === 'display' ? '600 ' : ''}${px}px ${fam}, system-ui, sans-serif`;
      c.font = font; let row = '';
      for (const w of l.text.split(' ')) { const next = row ? `${row} ${w}` : w; if (row && c.measureText(next).width > W - pad * 2) { rows.push({ t: row, px, font, color: l.color ?? ink, gap: 0 }); row = w; } else row = next; }
      rows.push({ t: row, px, font, color: l.color ?? ink, gap: (l.gap ?? 0.3) * unit });
    }
    const total = rows.reduce((a, r) => a + r.px * 1.16 + r.gap, 0);
    const k = Math.min(1, (H * 0.92) / total); // shrink vertically tight copy instead of clipping it
    c.textAlign = align; c.textBaseline = 'middle';
    let y = (H - total * k) / 2;
    for (const r of rows) { c.save(); c.font = r.font; c.fillStyle = r.color; c.translate(align === 'center' ? W / 2 : pad, y + (r.px * 1.16 * k) / 2); c.scale(k, k); c.fillText(r.t, 0, 0); c.restore(); y += (r.px * 1.16 + r.gap) * k; }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, width, height, background, ink, align, res, ready]);
  useEffect(() => () => tex.dispose(), [tex]);
  return <mesh {...rest}><planeGeometry args={[width, height]} /><meshBasicMaterial map={tex} transparent={!background} depthWrite={!!background} toneMapped={false} fog={false} /></mesh>;
}
