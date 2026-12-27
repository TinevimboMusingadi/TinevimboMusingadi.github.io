import type { Metadata } from 'next';
import localFont from 'next/font/local';
import Fallback from '@/components/space/ui/Fallback';
import SpaceGate from '@/components/space/SpaceGate';
import '@/components/space/ui/space.css';

const display = localFont({ src: '../fonts/michroma.woff2', weight: '400', display: 'swap' });
const body = localFont({ src: '../fonts/saira.woff2', weight: '400 700', display: 'swap' });

export const metadata: Metadata = {
  title: 'Starfall',
  description: 'A starship has crashed on an alien planet. Move from place to place in 3D and see Tinevimbo’s research, machines, prizes, library and life.',
  alternates: { canonical: '/space/' },
};

export default function SpacePage() {
  return (
    <>
      <style>{`:root{--font-orbit:${display.style.fontFamily};--font-body:${body.style.fontFamily}}`}</style>
      <Fallback />
      <SpaceGate />
    </>
  );
}
