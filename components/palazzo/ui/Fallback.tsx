import Link from 'next/link';
import { bays, DOOR, ENTRANCE, FACADE, ARENA_R, ROOM, ROOM_R, STATUE_R, type RoomId } from '../layout';
import { artworks, type Artwork } from '@/content/palazzo-art';
import { site } from '@/content/site';

export const roman = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

const links: Record<RoomId, { href: string; label: string }> = {
  origins: { href: '/#origins', label: 'Read how it began' },
  research: { href: '/research/', label: 'See the research' },
  engines: { href: '/workshop/', label: 'Visit the workshop' },
  observatory: { href: site.links.dimensional, label: 'Open Dimensional Dynamics' },
  victories: { href: '/#victories', label: 'See the victories' },
  library: { href: '/library/', label: 'Browse the library' },
  life: { href: '/life/', label: 'Look through the photos' },
};

/** Pen drawing of the building seen from above, in metres (x right, z down, entrance at the bottom). No hooks, so it renders on the server too. */
export function Plan({ open, place, onRoom, className = '' }: { open?: ReadonlySet<string>; place?: string; onRoom?: (id: RoomId) => void; className?: string }) {
  const d = DOOR.W / 2, e = ENTRANCE.W / 2, w = ROOM.W / 2;
  const leaves = (at: number, half: number, isOpen: boolean) => isOpen
    ? `M${-half} ${at} l-0.6 ${half * 0.95} M${half} ${at} l0.6 ${half * 0.95}`
    : `M${-half} ${at} L${half} ${at}`;
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden className={className}>
      <g>
        <circle r={FACADE.OUTER} className="ink-stroke ink-fill" />
        <circle r={FACADE.INNER} className="ink-stroke" />
        <circle r={FACADE.OUTER + 0.5} cx="0.3" cy="-0.2" className="ink-stroke ink-faint" />
        {/* piers of the facade */}
        <circle r={(FACADE.INNER + FACADE.OUTER) / 2} className="ink-stroke" strokeDasharray="1.2 4.02" style={{ strokeWidth: 3, vectorEffect: 'none', strokeLinecap: 'butt', opacity: 0.55 }} />
        <circle r={ROOM_R} className="ink-stroke" />
        <circle r={ARENA_R} className="ink-stroke" style={{ fill: '#f3e9d2' }} />
        <circle r={ARENA_R - 0.6} cx="-0.2" cy="0.2" className="ink-stroke ink-faint" />
        <circle r={STATUE_R} className="ink-stroke ink-fill" />
        <path className="ink-stroke ink-faint" d={`M0 ${-STATUE_R} V${STATUE_R} M${-STATUE_R} 0 H${STATUE_R}`} />
      </g>
      {/* the way in */}
      <rect x={-e} y={ARENA_R - 0.6} width={e * 2} height={FACADE.OUTER - ARENA_R + 1.6} fill={place === 'entrance' ? '#e8c9ae' : '#f3e9d2'} />
      <path className="ink-stroke" d={`M${-e} ${ARENA_R} V${FACADE.OUTER + 1} M${e} ${ARENA_R} V${FACADE.OUTER + 1}`} />
      <path className="ink-stroke ink-chalk" style={{ strokeWidth: 2 }} d={leaves(FACADE.INNER, e, !!open?.has('gate'))} />
      {bays.map((b) => {
        const here = place === b.id, isOpen = !!open?.has(b.id), deg = b.bay * 45, mid = ROOM_R + ROOM.DEPTH / 2;
        return (
          <g key={b.id} transform={`rotate(${-deg})`} onClick={onRoom && (() => onRoom(b.id))} className={onRoom ? 'group/room cursor-pointer' : undefined}>
            {onRoom && <title>{`Go to ${b.name}`}</title>}
            <rect x={-w} y={ROOM_R} width={ROOM.W} height={ROOM.DEPTH} className="ink-stroke transition-[fill] duration-300 group-hover/room:fill-[#e2b79b]!" style={{ fill: here ? '#e2a98c' : isOpen ? '#ecd6a4' : '#f3e9d2' }} />
            <rect x={-w + 0.9} y={ROOM_R + 1.1} width={ROOM.W - 2} height={ROOM.DEPTH - 1.9} className="ink-stroke ink-faint" style={{ pointerEvents: 'none' }} />
            <rect x={-d} y={ARENA_R - 0.5} width={d * 2} height={ROOM_R - ARENA_R + 0.9} fill="#f3e9d2" />
            <path className="ink-stroke ink-chalk" style={{ strokeWidth: 2 }} d={leaves(ARENA_R + 0.4, d, isOpen)} />
            <text transform={`translate(0 ${mid}) rotate(${deg})`} textAnchor="middle" dominantBaseline="central" style={{ font: '600 6.5px var(--font-cormorant)', fill: here ? '#7d2a18' : '#3b2a1a' }}>{roman[b.bay]}</text>
          </g>
        );
      })}
    </svg>
  );
}

function Pictures({ hall }: { hall: Artwork['hall'] }) {
  const list = artworks.filter((a) => a.hall === hall);
  if (!list.length) return null;
  return (
    <ul className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2">
      {list.map((a) => (
        <li key={a.id}>
          <figure className="flex gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={a.src} width={a.w} height={a.h} alt="" loading="lazy" decoding="async" className="h-28 w-24 shrink-0 border border-ink/25 bg-paper-3 object-contain p-1" />
            <figcaption className="min-w-0">
              <cite className="font-display text-xl font-semibold leading-tight">{a.title}</cite>
              <p className="text-base text-ink-soft">{a.artist}, {a.year}</p>
              <p className="mt-1 text-base leading-snug">{a.note}</p>
              <a href={a.href} className="ink-link inline-block py-1 text-base">{a.museum}</a>
              <span className="text-sm text-ink-soft"> · {a.licence}</span>
            </figcaption>
          </figure>
        </li>
      ))}
    </ul>
  );
}

/** The building on paper: for browsers without WebGL, screen readers and search. */
export default function Fallback() {
  return (
    <div id="palazzo-plan" className="mx-auto max-w-6xl px-6 pb-24 pt-32 md:px-10 md:pt-40">
      <header className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="font-hand text-3xl text-chalk">Pianta dell’edificio</p>
          <h1 className="mt-2 font-display text-5xl font-medium leading-[1.02] tracking-tight md:text-7xl">Il <em className="text-chalk">Colosseo</em> di Tinevimbo</h1>
          <p className="mt-6 max-w-xl text-lg text-ink-soft md:text-xl">
            I drew a colosseum with one room for each part of my work and life. This is its plan. Come in through the bronze gate at the foot of the drawing, cross the open arena, and pick any of the seven doors.
          </p>
          <p className="mt-6"><Link href="/explore/" className="ink-link inline-block py-2">← Back to the map of the codex</Link></p>
        </div>
        <Plan className="mx-auto w-full max-w-[26rem]" />
      </header>

      <h2 className="mt-20 font-display text-4xl font-semibold">The seven rooms</h2>
      <ol className="mt-6">
        {bays.map((b) => {
          const l = links[b.id];
          return (
            <li key={b.id} className="grid gap-x-8 gap-y-2 border-t border-ink/20 py-10 md:grid-cols-[6rem_1fr]">
              <span aria-hidden className="font-display text-5xl font-light italic text-chalk">{roman[b.bay]}</span>
              <div>
                <p lang="la" className="font-hand text-2xl leading-none text-ink-soft">{b.latin}</p>
                <h3 className="font-display text-4xl font-semibold leading-tight">{b.name}</h3>
                <p className="mt-2 text-lg">{/[.?!]$/.test(b.blurb) ? b.blurb : `${b.blurb}.`}</p>
                <p className="mt-2">
                  {b.id === 'observatory'
                    ? <a href={l.href} className="ink-link inline-block py-1">{l.label} →</a> // a separate static site, not a Next route
                    : <Link href={l.href} className="ink-link inline-block py-1">{l.label} →</Link>}
                </p>
                <Pictures hall={b.id} />
              </div>
            </li>
          );
        })}
      </ol>

      {artworks.some((a) => a.hall === 'arena') && (
        <section className="border-t border-ink/20 pt-10" aria-labelledby="arena-pictures">
          <h2 id="arena-pictures" className="font-display text-4xl font-semibold">Hung around the arena</h2>
          <Pictures hall="arena" />
        </section>
      )}
    </div>
  );
}
