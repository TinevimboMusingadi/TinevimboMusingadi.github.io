import { themeLabels, type Project } from '@/content/projects';

export function fmtMonth(d: string) {
  const [y, m, day] = d.split('-').map(Number);
  return new Date(y, (m || 1) - 1, day || 1).toLocaleDateString('en-GB', { day: day ? 'numeric' : undefined, month: 'short', year: 'numeric' });
}
const repoUrl = (r: string) => `https://github.com/TinevimboMusingadi/${r}`;

/** One project as a row: name and one line first, the detail only when asked for. */
export default function ProjectCard({ p, stars, brief = false }: { p: Project; stars?: number; brief?: boolean }) {
  const links = [...(p.links ?? []), ...(p.repo && !p.links?.some((l) => l.href.includes(p.repo!)) ? [{ label: 'Code', href: repoUrl(p.repo) }] : [])];
  return (
    <article className="flex h-full flex-col">
      <h3 className="text-lg font-semibold leading-snug">{links[0] ? <a href={links[0].href} className="hover:text-accent">{p.title}</a> : p.title}</h3>
      <p className="mt-1 text-sm text-ink-faint">{fmtMonth(p.when)}, {p.themes.map((t) => themeLabels[t]).join(', ').toLowerCase().replace(/tpus/g, 'TPUs').replace(/\brl\b/g, 'RL')}{stars ? `, ★ ${stars}` : ''}</p>
      <p className="mt-2 text-ink-soft">{p.novelty}</p>
      {!brief && (
        <details className="mt-2 text-[0.95rem] text-ink-soft">
          <summary className="cursor-pointer font-medium text-ink hover:text-accent">More detail</summary>
          <p className="mt-2">{p.summary}</p>
          {p.stack && <p className="mt-2 text-sm text-ink-faint">Built with {p.stack.join(', ')}</p>}
        </details>
      )}
      {(links.length > 0 || p.privateNote) && (
        <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[0.95rem]">
          {links.map((l) => <a key={l.href} href={l.href} className="link">{l.label}</a>)}
          {p.privateNote && <span className="text-ink-faint">{p.privateNote}</span>}
        </p>
      )}
    </article>
  );
}
