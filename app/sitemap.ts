import type { MetadataRoute } from 'next';
import { site } from '@/content/site';
export const dynamic = 'force-static';
export default function sitemap(): MetadataRoute.Sitemap {
  return ['', 'explore/', 'research/', 'workshop/', 'library/', 'life/', 'now/', 'palazzo/', 'space/'].map((p) => ({ url: `${site.url}/${p}`, changeFrequency: 'weekly', priority: p ? 0.7 : 1 }));
}
