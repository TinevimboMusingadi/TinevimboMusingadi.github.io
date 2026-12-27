import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="mx-auto max-w-5xl px-6 py-32">
      <h1 className="text-4xl font-semibold tracking-tight">This page doesn’t exist</h1>
      <p className="mt-3 text-lg text-ink-soft">The link may be old, or the page may have moved.</p>
      <Link href="/" className="btn btn-main mt-8">Go to the home page</Link>
    </section>
  );
}
