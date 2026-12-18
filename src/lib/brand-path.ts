import type { BrandId } from '@/data/types';

/** 公开链接保持稳定，不随展示名或录入目录改名。代理也使用这份小表。 */
export const BRAND_SLUG: Record<BrandId, string> = {
  L: 'labocosmetica',
  M: 'maniac-line',
  F: 'mafra',
  K: 'koch-chemie',
  C: 'carpro',
  G: 'gyeon',
  B: 'bolasolution',
  N: 'feynlab',
  P: 'ps',
};

export function brandFromSlug(slug: string): BrandId | undefined {
  return (Object.keys(BRAND_SLUG) as BrandId[]).find((id) => BRAND_SLUG[id] === slug);
}

export function brandPath(brand: BrandId) {
  return `/brands/${BRAND_SLUG[brand]}` as const;
}
