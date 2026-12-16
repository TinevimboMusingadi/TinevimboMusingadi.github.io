import InkSketch from '@/components/ink/InkSketch';
import { themeLabels, type Project } from '@/content/projects';

const kindLabel = { research: 'Research', engineering: 'Engineering', both: 'Research + Engineering' };

export function fmtMonth(ym: string) {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, (m || 1) - 1, 1).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
}

export default function ProjectCard({ p, index, stars }: { p: Project; index?: number; stars?: number }) {
  const primary = p.links?.[0]?.href ?? (p.repo ? `https://github.com/TinevimboMusingadi/${p.repo}` : undefined);
  return (
    <article className="leaf group relative flex h-full flex-col p-6">
      <div className="mb-4 flex items-start justify-between gap-3">
        <span className="smallcaps text-[0.8rem] text-ink-soft">
          {index !== undefined && <span className="mr-2 font-display italic text-chalk">Fig. {index + 1}</span>}
          {kindLabel[p.kind]}
        </span>
        <span className="font-mono text-xs text-ink-faint">{fmtMonth(p.when)}</span>
      </div>
      <InkSketch id={p.sketch} className="mx-auto mb-4 h-32 w-full max-w-[220px] transition-transform duration-700 group-hover:scale-105" />
      <h3 className="font-display text-2xl font-semibold leading-tight">
        {primary ? (
          <a href={primary} className="after:absolute after:inset-0 hover:text-chalk">
            {p.title}
          </a>
        ) : (
          p.title
        )}
      </h3>
      <p className="mt-3 text-[1.02rem] italic text-ink">{p.novelty}</p>
      <p className="mt-3 text-[0.95rem] text-ink-soft">{p.summary}</p>
      <div className="mt-auto pt-5">
        <div className="flex flex-wrap gap-1.5">
          {p.themes.map((t) => (
            <span key={t} className="border border-ink/20 px-2 py-0.5 text-xs text-ink-soft">
              {themeLabels[t]}
            </span>
          ))}
        </div>
        <div className="relative z-10 mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          {p.links?.map((l) => (
            <a key={l.href} href={l.href} className="ink-link">
              {l.label} →
            </a>
          ))}
          {p.repo && !p.links?.some((l) => l.href.includes(p.repo!)) && (
            <a href={`https://github.com/TinevimboMusingadi/${p.repo}`} className="ink-link">
              GitHub →
            </a>
          )}
          {p.privateNote && <span className="font-hand text-base text-ink-faint">{p.privateNote}</span>}
          {stars ? <span className="font-mono text-xs text-ink-faint">★ {stars}</span> : null}
        </div>
      </div>
    </article>
  );
}
