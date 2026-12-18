import type { Metadata, Viewport } from 'next';
import { Geist } from 'next/font/google';
import { FilterProvider } from '@/components/filter-state';
import { GuideProvider } from '@/components/guide-state';
import { OfflineSupport } from '@/components/offline-support';
import { SITE_NAME, SITE_URL } from '@/lib/site';
import './globals.css';

const sans = Geist({
  weight: ['400', '500', '600', '700'],
  subsets: ['latin'],
  variable: '--font-sans',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_NAME,
};

export const viewport: Viewport = {
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7f7f8' },
    { media: '(prefers-color-scheme: dark)', color: '#111214' },
  ],
};

export default function RootLayout({ children, modal }: LayoutProps<'/'>) {
  return (
    <html lang="zh-CN" className={sans.variable}>
      <body>
        <FilterProvider><GuideProvider>
          {children}
          {modal}
          <OfflineSupport />
        </GuideProvider></FilterProvider>
      </body>
    </html>
  );
}
