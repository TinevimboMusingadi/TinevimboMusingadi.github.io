import type { Metadata } from 'next';
import Fallback from '@/components/palazzo/ui/Fallback';
import PalazzoGate from '@/components/palazzo/PalazzoGate';

export const metadata: Metadata = {
  title: 'Il Colosseo',
  description: 'Walk through a 3D Renaissance colosseum: open seven doors onto Tinevimbo’s research, machines, prizes, library and life, with real museum art and original music.',
  alternates: { canonical: '/palazzo/' },
};

export default function PalazzoPage() {
  return (<><Fallback /><PalazzoGate /></>);
}
