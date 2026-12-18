import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { ProductDetail } from '@/components/product-detail';
import { BRAND, PRODUCTS, PRODUCT_BY_ID } from '@/data';
import { brandPath } from '@/lib/brand-path';
import { productLabel, productMetadata } from '@/lib/seo';

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: PageProps<'/p/[id]'>): Promise<Metadata> {
  const p = PRODUCT_BY_ID.get((await params).id);
  return p ? productMetadata(p) : {};
}

/** 独立地址直接输出完整内容，列表弹窗仍使用可流式加载的骨架。 */
export default async function ProductPage({ params }: PageProps<'/p/[id]'>) {
  const p = PRODUCT_BY_ID.get((await params).id);
  if (!p) notFound();
  return (
    <main className="page-detail">
      <Breadcrumbs items={[
        { name: BRAND[p.brand], path: brandPath(p.brand) },
        { name: productLabel(p), path: `/p/${p.id}` },
      ]} />
      <article className="page-sheet">
        <ProductDetail p={p} standalone />
      </article>
    </main>
  );
}
