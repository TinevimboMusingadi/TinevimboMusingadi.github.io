import type { Metadata } from 'next';
import PageHead from '@/components/ui/PageHead';
import Tours from '@/components/ui/Tours';

export const metadata: Metadata = { title: '3D tours', description: 'Two places to look around in 3D: a crashed starship on another planet, and a colosseum full of art.', alternates: { canonical: '/explore/' } };

export default function Explore() {
  return (
    <>
      <PageHead title="3D tours">The same work and life as the rest of this site, laid out as places you can look around. They run in your browser, with nothing to install.</PageHead>
      <section className="mx-auto max-w-5xl px-6"><Tours /></section>
    </>
  );
}
