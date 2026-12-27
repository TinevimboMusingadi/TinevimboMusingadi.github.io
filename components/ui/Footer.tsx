import Link from 'next/link';
import { site } from '@/content/site';

const links = [
  ['GitHub', site.links.github], ['Work GitHub', site.links.githubWork], ['LinkedIn', site.links.linkedin], ['llms.txt', '/llms.txt'],
];

export default function Footer() {
  return (
    <footer className="mt-24 border-t border-paper-3">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-6 py-10 text-sm text-ink-soft md:flex-row md:items-center md:justify-between">
        <p>{site.name}, {site.location}</p>
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          <li><Link href="/now/" className="hover:text-ink">What I’m doing now</Link></li>
          {links.map(([label, href]) => <li key={href}><a href={href} className="hover:text-ink">{label}</a></li>)}
        </ul>
      </div>
    </footer>
  );
}
