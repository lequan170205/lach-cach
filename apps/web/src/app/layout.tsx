import type { Metadata } from 'next';
import { Archivo } from 'next/font/google';
import type { ReactNode } from 'react';
import { SITE_URL } from '@/shared/site-url';
import './globals.css';

const archivo = Archivo({
  variable: '--font-archivo',
  subsets: ['latin', 'vietnamese'],
  axes: ['wdth'],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Lach Cach | Mechanical keyboard parts',
    template: '%s | Lach Cach',
  },
  description:
    'Kits, switches and keycaps to build a mechanical keyboard that is truly yours.',
  // Titles and descriptions are taken from the page itself.
  openGraph: {
    type: 'website',
    siteName: 'Lach Cach',
    locale: 'en_US',
    images: {
      url: '/builder/image',
      width: 1200,
      height: 630,
      alt: 'A mechanical keyboard on a desk mat',
    },
  },
  twitter: { card: 'summary_large_image' },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={archivo.variable}>
      <body className="flex min-h-dvh flex-col font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
