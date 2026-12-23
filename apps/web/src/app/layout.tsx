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
    default: 'Lách Cách | Linh kiện bàn phím cơ',
    template: '%s | Lách Cách',
  },
  description:
    'Kit, switch và keycap để tự ráp một chiếc bàn phím cơ đúng ý bạn.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" className={archivo.variable}>
      <body className="flex min-h-dvh flex-col font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
