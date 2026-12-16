import Link from 'next/link';
import { site } from '@/content/site';

export default function Footer() {
  return (
    <footer className="relative mt-24 border-t border-ink/15">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-16 md:grid-cols-3 md:px-10">
        <div>
          <p className="font-display text-3xl italic">Colophon</p>
          <p className="mt-3 text-ink-soft">
            Set in Cormorant & EB Garamond, with notes in Caveat. Drawn in SVG, animated with GSAP & Framer Motion, built with Next.js. Made in Harare.
          </p>
        </div>
        <div>
          <p className="smallcaps text-sm text-ink-soft">Correspondence</p>
          <ul className="mt-3 space-y-1.5">
            <li><a className="ink-link" href={site.links.github}>GitHub · TinevimboMusingadi</a></li>
            <li><a className="ink-link" href={site.links.githubWork}>GitHub (work) · musingadi360</a></li>
            <li><a className="ink-link" href={site.links.linkedin}>LinkedIn · kingtine</a></li>
          </ul>
        </div>
        <div>
          <p className="smallcaps text-sm text-ink-soft">Other notebooks</p>
          <ul className="mt-3 space-y-1.5">
            <li><a className="ink-link" href={site.links.kwtfsBlog}>Knowing when to think fast or slow</a></li>
            <li><a className="ink-link" href={site.links.steeringBlog}>Batched steering on TPU</a></li>
            <li><a className="ink-link" href={site.links.dimensional}>Dimensional Dynamics</a></li>
            <li><a className="ink-link" href="/llms.txt">llms.txt (for agents)</a></li>
          </ul>
        </div>
      </div>
      <p className="pb-10 text-center font-hand text-lg text-ink-faint">
        <span className="mirror" tabIndex={0} title="Hover to read">Made by a curious mind in Harare</span>
      </p>
    </footer>
  );
}
