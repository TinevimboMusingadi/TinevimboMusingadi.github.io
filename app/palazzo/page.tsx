import type { Metadata } from 'next';
import localFont from 'next/font/local';
import Fallback from '@/components/palazzo/ui/Fallback';
import PalazzoGate from '@/components/palazzo/PalazzoGate';
import '@/components/palazzo/ui/palazzo.css';

const cormorant = localFont({ src: [{ path: '../fonts/cormorant.woff2', weight: '300 600', style: 'normal' }, { path: '../fonts/cormorant-italic.woff2', weight: '300 600', style: 'italic' }], display: 'swap' });
const garamond = localFont({ src: [{ path: '../fonts/garamond.woff2', weight: '400 800', style: 'normal' }, { path: '../fonts/garamond-italic.woff2', weight: '400 800', style: 'italic' }], display: 'swap' });
const caveat = localFont({ src: '../fonts/caveat.woff2', weight: '400 700', display: 'swap' });

export const metadata: Metadata = {
  title: 'The Colosseum in 3D',
  description: 'Walk through a 3D colosseum: open seven doors onto Tinevimbo’s research, machines, prizes, library and life, with real museum art and original music.',
  alternates: { canonical: '/palazzo/' },
};

export default function PalazzoPage() {
  return (
    <div className="palazzo-theme">
      <style>{`:root{--font-cormorant:${cormorant.style.fontFamily};--font-garamond:${garamond.style.fontFamily};--font-caveat:${caveat.style.fontFamily}}`}</style>
      <Fallback />
      <PalazzoGate />
    </div>
  );
}
