'use client';
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SketchArt } from './sketches';
import type { SketchId } from '@/content/projects';

/** An ink drawing that draws itself when scrolled into view (or tied to scroll with `scrub`). */
export default function InkSketch({
  id,
  className = '',
  scrub = false,
  label,
  duration = 2.4,
}: {
  id: SketchId;
  className?: string;
  scrub?: boolean;
  label?: string;
  duration?: number;
}) {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const els = Array.from(svg.querySelectorAll<SVGGeometryElement>('path, circle, ellipse, rect, line, polyline'));
    els.forEach((el) => {
      const len = Math.ceil(el.getTotalLength?.() ?? 400);
      el.style.strokeDasharray = `${len}`;
      el.style.strokeDashoffset = `${len}`;
    });
    const texts = svg.querySelectorAll('text');
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: scrub
          ? { trigger: svg, start: 'top 90%', end: 'bottom 40%', scrub: 0.8 }
          : { trigger: svg, start: 'top 85%', once: true },
      });
      tl.to(els, { strokeDashoffset: 0, duration, ease: 'power2.inOut', stagger: { each: duration / Math.max(els.length, 1) / 1.6 } });
      if (texts.length) tl.from(texts, { opacity: 0, duration: 0.6 }, '-=0.6');
    }, svg);
    return () => ctx.revert();
  }, [id, scrub, duration]);

  return (
    <svg
      ref={ref}
      viewBox="0 0 240 180"
      className={className}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <SketchArt id={id} />
    </svg>
  );
}
