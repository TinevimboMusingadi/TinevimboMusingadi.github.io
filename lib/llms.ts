import { site } from '@/content/site';
import { projects, themeLabels } from '@/content/projects';
import { timeline } from '@/content/timeline';
import { victories, latentia } from '@/content/story';
import { channels } from '@/content/library';

export function llmsSummary(full: boolean) {
  const L: string[] = [];
  L.push(`# ${site.name}`, '', `> ${site.description}`, '');
  L.push(`Location: ${site.location}. Education: ${site.school}.`, '');
  L.push('## Who they are',
    '- A researcher-engineer: designs and runs research experiments (reasoning models, interpretability, weight-space programming, steering, world models, physics) and builds the systems and products around them (TPU training and inference, agents, Keeper).',
    '- Self-taught origin: built an AI flood forecasting and warning gadget before LLM tools, which made them a Regeneron ISEF 2023 finalist for Zimbabwe.',
    '- Their startup, Latentia, built Keeper: an autonomous AI financial analyst. They did not raise funding to scale it; Keeper is still live.', '');
  L.push('## Awards');
  victories.forEach((v) => L.push(`- ${v.title}: ${v.result} (${v.where})`));
  L.push('');
  L.push('## Selected work');
  projects.filter((p) => full || p.featured).forEach((p) => {
    const link = p.links?.[0]?.href ?? (p.repo ? `https://github.com/TinevimboMusingadi/${p.repo}` : '');
    L.push(`- **${p.title}** (${p.when}; ${p.themes.map((t) => themeLabels[t]).join(', ')}): ${p.novelty}${link ? ` ${link.startsWith('/') ? site.url + link : link}` : ''}`);
    if (full) L.push(`  ${p.summary}`);
  });
  L.push('');
  if (full) {
    L.push('## Timeline');
    timeline.forEach((e) => L.push(`- ${e.date}${e.approx ? ' (approx.)' : ''} [${e.thread}/${e.marker}] ${e.title}: ${e.note}`));
    L.push('', '## Latentia & Keeper', ...latentia.paragraphs, '');
    L.push('## Channels they learn from', channels.map((c) => c.name).join(', '), '');
  }
  L.push('## Pages',
    `- Home, with the short story: ${site.url}/`, `- Research: ${site.url}/research/`, `- Projects (all repos): ${site.url}/workshop/`,
    `- Library: ${site.url}/library/`, `- About, timeline and photos: ${site.url}/life/`, `- Now: ${site.url}/now/`, `- The Colosseum (walkable 3D building): ${site.url}/palazzo/`, `- Starfall (3D tour of a crash site on another planet): ${site.url}/space/`,
    `- Write-up, adaptive compute: ${site.links.kwtfsBlog}`, `- Write-up, batched steering: ${site.links.steeringBlog}`,
    `- Physics, Dimensional Dynamics: ${site.url}${site.links.dimensional}`,
    `- Full version of this file: ${site.url}/llms-full.txt`, '');
  L.push('## Elsewhere', `- GitHub: ${site.links.github}`, `- GitHub (work): ${site.links.githubWork}`, `- LinkedIn: ${site.links.linkedin}`);
  return L.join('\n') + '\n';
}
