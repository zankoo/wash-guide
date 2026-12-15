import type { Metadata, Viewport } from 'next';
import { Geist } from 'next/font/google';
import { FilterProvider } from '@/components/filter-state';
import { GuideProvider } from '@/components/guide-state';
import { OfflineSupport } from '@/components/offline-support';
import { SITE_URL } from '@/lib/site';
import './globals.css';

const sans = Geist({
  weight: ['400', '500', '600', '700'],
  subsets: ['latin'],
  variable: '--font-sans',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: '洗车施工速查', template: '%s · 洗车施工速查' },
  description:
    'Labocosmetica、Maniac Line、MAFRA、Koch-Chemie、CarPro、GYEON、BolaSolution、FEYNLAB、P&S 九个品牌汽美产品的官方稀释比例、施工步骤和洗车流程速查，可按施工工具换算加水量和原液量。',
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
