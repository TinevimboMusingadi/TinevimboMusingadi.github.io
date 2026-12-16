import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, EB_Garamond, Caveat, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import Nav from '@/components/ui/Nav';
import Footer from '@/components/ui/Footer';
import SmoothScroll from '@/components/motion/SmoothScroll';
import { site } from '@/content/site';

const cormorant = Cormorant_Garamond({ subsets: ['latin'], weight: ['300', '400', '500', '600'], style: ['normal', 'italic'], variable: '--font-cormorant', display: 'swap' });
const garamond = EB_Garamond({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--font-garamond', display: 'swap' });
const caveat = Caveat({ subsets: ['latin'], weight: ['400', '600'], variable: '--font-caveat', display: 'swap' });
const mono = JetBrains_Mono({ subsets: ['latin'], weight: ['400'], variable: '--font-jetbrains', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} · The Codex`, template: `%s · ${site.name}` },
  description: site.description,
  authors: [{ name: site.name, url: site.url }],
  openGraph: {
    type: 'profile',
    title: `${site.name} · The Codex`,
    description: site.description,
    url: site.url,
    images: [{ url: '/og.jpg', width: 1200, height: 630, alt: site.name }],
  },
  twitter: { card: 'summary_large_image', title: site.name, description: site.description, images: ['/og.jpg'] },
  alternates: { canonical: '/' },
  icons: { icon: '/favicon.svg' },
};

export const viewport: Viewport = { themeColor: '#f3e9d2', width: 'device-width', initialScale: 1 };

const personLd = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: site.name,
  alternateName: 'kingtine',
  url: site.url,
  image: `${site.url}/photos/econet-portrait.webp`,
  jobTitle: 'Researcher-engineer (AI research & engineering)',
  description: site.description,
  address: { '@type': 'PostalAddress', addressLocality: 'Harare', addressCountry: 'ZW' },
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'Harare Institute of Technology' },
  knowsAbout: [
    'Reasoning models', 'Adaptive test-time compute', 'Mechanistic interpretability', 'Weight-space programming',
    'LLM steering', 'Speculative decoding', 'Reinforcement learning (GRPO)', 'JAX', 'Google Cloud TPUs', 'AI agents',
  ],
  award: [
    'Econet E-Novate Hackathon 2026, 3rd place (University Category)',
    'POTRAZ AI4I Challenge 2026, Champion',
    'Cassava AI Hackathon at Deep Learning Indaba 2026, 3rd prize',
    'Regeneron ISEF 2023 finalist (Zimbabwe)',
  ],
  sameAs: [site.links.github, site.links.githubWork, site.links.linkedin],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${garamond.variable} ${caveat.variable} ${mono.variable}`}>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personLd) }} />
        <SmoothScroll />
        <Nav />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
