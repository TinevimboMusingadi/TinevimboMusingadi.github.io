import { channels, shelves, type Channel } from '@/content/library';

export default function Bookshelf() {
  return (
    <div className="grid gap-12 md:grid-cols-3">
      {(Object.keys(shelves) as Channel['shelf'][]).map((k) => (
        <section key={k}>
          <h3 className="text-xl font-semibold">{shelves[k].title}</h3>
          <p className="mt-1 text-sm text-ink-faint">{shelves[k].note}</p>
          <ul className="mt-4">
            {channels.filter((c) => c.shelf === k).map((c) => (
              <li key={c.handle} className="border-t border-paper-3 py-4">
                <a href={c.url} className="font-medium hover:text-accent">{c.name}</a>
                <p className="mt-1 text-[0.95rem] text-ink-soft">{c.why}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
