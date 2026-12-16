import Link from 'next/link';
import InkSketch from '@/components/ink/InkSketch';

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[80svh] max-w-3xl flex-col items-center justify-center px-6 pt-24 text-center">
      <InkSketch id="quill" className="h-40 w-56" />
      <p className="mt-6 font-display text-8xl italic text-chalk">CDIV</p>
      <h1 className="mt-2 font-display text-4xl">This page was never written.</h1>
      <p className="mt-3 text-ink-soft">Maybe it’s still in the margins of a notebook somewhere.</p>
      <Link href="/explore/" className="ink-link mt-8 text-lg">Return to the map →</Link>
    </section>
  );
}
