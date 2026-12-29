import Link from 'next/link';
import { site } from '@/content/site';
import { spaceAssets } from '@/content/space-assets';
import { sites, type SiteId } from '../world';
import StarChart from './StarChart';

const links: Record<SiteId, { href: string; label: string; more: string }> = {
  origins: { href: '/#origins', label: 'Read how it began', more: 'The first thing I built that travelled further than I had: a device to warn people that a flood is coming.' },
  research: { href: '/research/', label: 'See the research', more: 'Teaching a model when to think fast and when to think slowly, and using interpretability tools to read and edit its weights.' },
  engines: { href: '/workshop/', label: 'See the projects', more: 'The machines behind the ideas: training and steering on TPUs, faster decoding, and agents that do real work.' },
  physics: { href: site.links.dimensional, label: 'Dimensional Dynamics · All 48 experiments', more: 'My physics side quest asks whether the passage of time itself could drive the expansion of empty space, across 48 journal entries.' },
  victories: { href: '/#victories', label: 'See the awards', more: 'Third place at Econet E-Novate 2026, Champion of the POTRAZ AI4I Challenge 2026, third prize at the Cassava AI Hackathon, and a finalist for Zimbabwe at Regeneron ISEF 2023.' },
  library: { href: '/library/', label: 'Browse the library', more: 'The people I keep learning from, and the works I return to.' },
  life: { href: '/life/', label: 'Look through the photos', more: 'The people and places around the work.' },
};

/** The crash site in words and one chart: for browsers without WebGL, screen readers and search. */
export default function Fallback() {
  return (
    <div id="space-plan" className="space-world sw-page">
      <div className="sw-page-in">
        <header>
          <div>
            <p className="sw-owner">{site.name}</p>
            <h1>Starfall</h1>
            <p className="sw-page-lead">A ship has come down on a dusky planet under a ringed giant and a black hole. Seven sites lie within a short walk of the wreck, and each one holds a part of my work and life. The ship is fiction. Everything at the sites is true.</p>
            <p><Link href="/" className="sw-text">Back to the home page</Link></p>
          </div>
          <StarChart />
        </header>
        <h2>The seven sites</h2>
        <ol>
          {sites.map((s) => {
            const l = links[s.id], text = <>{l.label} <span aria-hidden>→</span></>;
            return (
              <li key={s.id} style={{ ['--place' as string]: s.color }}>
                <p className="sw-page-dist">{Math.round(Math.hypot(s.x, s.z))} m from the ship</p>
                <div>
                  <h3>{s.name}</h3>
                  <p className="sw-page-blurb">{s.blurb}.</p>
                  <p>{l.more}</p>
                  {/* Dimensional Dynamics is a separate static site, not a Next route */}
                  {s.id === 'physics' ? <a href={l.href} className="sw-cta">{text}</a> : <Link href={l.href} className="sw-cta">{text}</Link>}
                </div>
              </li>
            );
          })}
        </ol>
        <h2 id="credits">Picture and model credits</h2>
        <p className="sw-page-lead">The planet, stars, ground and spacecraft use real imagery and models. NASA does not endorse this site.</p>
        <ul className="sw-credits">
          {spaceAssets.filter((a) => a.id !== 'ground-normal').map((a) => <li key={a.id}><a href={a.source}>{a.title.replace(', colour', '')}</a>, {a.credit}. {a.licence}.</li>)}
        </ul>
      </div>
    </div>
  );
}
