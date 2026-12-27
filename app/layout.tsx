import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource/kanit/thai-500.css';
import '@fontsource/kanit/latin-500.css';
import '@fontsource/kanit/thai-700.css';
import '@fontsource/kanit/latin-700.css';
import '@fontsource/ibm-plex-sans-thai/thai-400.css';
import '@fontsource/ibm-plex-sans-thai/latin-400.css';
import '@fontsource/ibm-plex-sans-thai/thai-600.css';
import '@fontsource/ibm-plex-sans-thai/latin-600.css';
import { getContent } from '../lib/data';

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export async function generateMetadata(): Promise<Metadata> {
  const { site, hero } = await getContent();
  const title = `${site.name} | ${site.nickname}`;
  return {
    metadataBase: new URL(host ? `https://${host}` : 'http://localhost:3000'),
    title: { default: title, template: `%s | ${site.name}` },
    description: site.description,
    icons: { icon: '/img/icon.png' },
    openGraph: { title, description: site.description, locale: 'th_TH', type: 'website', images: [hero.image || site.logo || '/img/logo.png'] },
  };
}

export const viewport: Viewport = { themeColor: '#0e1114' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}
