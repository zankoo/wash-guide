import type { MetadataRoute } from 'next';
import { BRANDS, FLOWS, PRODUCTS, imageSrc } from '@/data';
import { brandPath } from '@/lib/brand-path';
import { flowPath } from '@/lib/flow-path';
import { SITE_URL, siteUrl } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: siteUrl('/') },
    { url: siteUrl('/flows') },
    ...BRANDS.map((brand) => ({ url: siteUrl(brandPath(brand)) })),
    ...FLOWS.filter((f) => f.kind === 'off').map((f) => ({ url: siteUrl(flowPath(f)) })),
    ...PRODUCTS.map((p) => {
      const src = imageSrc(p);
      return { url: siteUrl(`/p/${p.id}`), images: src ? [new URL(src, SITE_URL).href] : undefined };
    }),
  ];
}
