'use client';
import { useEffect, useRef, useState } from 'react';
import sizes from '@/content/photo-sizes.json';

type PhotoName = keyof typeof sizes;

/** A photo "plate": sepia until it scrolls into view or is hovered, then it blooms into colour. */
export default function Plate({
  name,
  alt,
  caption,
  className = '',
  priority = false,
  tilt = 0,
  fit = 'cover',
}: {
  name: PhotoName | string;
  alt: string;
  caption?: string;
  className?: string;
  priority?: boolean;
  tilt?: number;
  fit?: 'cover' | 'contain';
}) {
  const ref = useRef<HTMLElement>(null);
  const [bloom, setBloom] = useState(false);
  const dim = (sizes as Record<string, { w: number; h: number }>)[name];

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => setBloom(e.isIntersecting && e.intersectionRatio > 0.55),
      { threshold: [0, 0.55, 1] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <figure ref={ref} className={`group ${className}`} style={{ rotate: `${tilt}deg` }}>
      <div className="plate h-full w-full" data-bloom={bloom}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/photos/${name}.webp`}
          alt={alt}
          width={dim?.w}
          height={dim?.h}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          className={`h-full w-full ${fit === 'cover' ? 'object-cover' : 'object-contain'}`}
        />
      </div>
      {caption && <figcaption className="mt-2 font-hand text-lg text-ink-soft">{caption}</figcaption>}
    </figure>
  );
}
