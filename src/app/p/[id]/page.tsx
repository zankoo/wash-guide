import type { Metadata } from 'next';
import Link from 'next/link';
import { codeForLabel } from '@/lib/catalog';
import { notFound } from 'next/navigation';
import { DetailSuspense, ProductDetail } from '@/components/product-detail';
import { BRAND, PRODUCTS, PRODUCT_BY_ID, imageSrc } from '@/data';

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: PageProps<'/p/[id]'>): Promise<Metadata> {
  const p = PRODUCT_BY_ID.get((await params).id);
  if (!p) return {};
  const code = codeForLabel(p);
  const title = code ? `${p.name} (${code})` : p.name;
  const ratios = p.dilutions.slice(0, 3).map(({ scene, originalText }) => `${scene} ${originalText}`).join('；');
  const description = `${BRAND[p.brand]} ${title}：${p.type}。${ratios ? `官方稀释比例：${ratios}。` : ''}`;
  const image = imageSrc(p);
  return {
    title: `${title} · ${BRAND[p.brand]}`,
    description,
    openGraph: { title, description, images: image ? [image] : undefined },
  };
}

async function Detail({ params }: { params: PageProps<'/p/[id]'>['params'] }) {
  const p = PRODUCT_BY_ID.get((await params).id);
  if (!p) notFound();
  return <ProductDetail p={p} standalone />;
}

/** 直接打开或刷新 /p/[id] 时的独立产品页 */
export default function ProductPage({ params }: PageProps<'/p/[id]'>) {
  return (
    <main className="page-detail">
      <nav className="page-nav">
        <Link href="/">← 产品速查</Link>
        <Link href="/flows">洗车流程</Link>
      </nav>
      <article className="page-sheet">
        <DetailSuspense>
          <Detail params={params} />
        </DetailSuspense>
      </article>
    </main>
  );
}
