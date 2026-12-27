import sizes from '@/content/photo-sizes.json';

/** A photo from public/photos, cropped to fill its box. */
export default function Photo({ name, alt, className = '', priority = false }: { name: string; alt: string; className?: string; priority?: boolean }) {
  const d = (sizes as Record<string, { w: number; h: number }>)[name];
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/photos/${name}.webp`} alt={alt} width={d?.w} height={d?.h} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} decoding="async" className={`rounded-lg bg-paper-3 object-cover ${className}`} />;
}
