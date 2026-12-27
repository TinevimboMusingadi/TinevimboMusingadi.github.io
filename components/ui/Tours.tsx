import Link from 'next/link';

export const tours = [
  { href: '/space/', image: '/tours/starfall.webp', title: 'Starfall', text: 'A crashed starship on another planet, under a black hole. Move from place to place and look around.', alt: 'A crashed starship on a dusky planet beneath a ringed giant' },
  { href: '/palazzo/', image: '/tours/colosseum.webp', title: 'The Colosseum', text: 'Seven rooms around an open arena, with real museum art on the walls and music in the arches.', alt: 'The arena of a stone colosseum with arched doors' },
];

export default function Tours() {
  return (
    <ul className="grid gap-10 md:grid-cols-2">
      {tours.map((t) => (
        <li key={t.href}>
          <Link href={t.href} className="group block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={t.image} alt={t.alt} width={960} height={560} loading="lazy" className="aspect-[12/7] w-full rounded-lg bg-paper-3 object-cover" />
            <h3 className="mt-4 text-xl font-semibold group-hover:text-accent">{t.title}</h3>
            <p className="mt-1 text-ink-soft">{t.text}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
