import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { BRAND, BRANDS, CATS, FLOWS, type BrandId } from '@/data';
import { productSummaries } from '@/data/catalog';
import { BRAND_SLUG, brandFromSlug, brandPath } from '@/lib/brand-path';
import { flowHref } from '@/lib/flow-path';
import { pageMetadata, productLabel } from '@/lib/seo';
import styles from './directory.module.css';

export function generateStaticParams() {
  return BRANDS.map((id) => ({ slug: BRAND_SLUG[id] }));
}

function catalog(brand: BrandId) {
  const products = productSummaries.filter((p) => p.brand === brand);
  const groups = CATS.map(([id, name]) => ({
    id, name, items: products.filter((p) => p.category === id),
  })).filter(({ items }) => items.length);
  const flows = FLOWS.filter((f) => f.brand === brand);
  return { name: BRAND[brand], count: products.length, groups, flows };
}

export async function generateMetadata({ params }: PageProps<'/brands/[slug]'>): Promise<Metadata> {
  const brand = brandFromSlug((await params).slug);
  if (!brand) return {};
  const { name, count, groups, flows } = catalog(brand);
  const categories = groups.slice(0, 4).map((g) => g.name).join('、');
  return pageMetadata({
    path: brandPath(brand),
    title: `${name} 洗车产品目录、稀释比例与施工流程`,
    description: `按${categories}等用途查找 ${count} 款 ${name} 产品。对照瓶身名称、常用配比和用法，查看适用材质与施工步骤，另附 ${flows.length} 套洗车流程与组合。`,
  });
}

export default async function BrandPage({ params }: PageProps<'/brands/[slug]'>) {
  const brand = brandFromSlug((await params).slug);
  if (!brand) notFound();
  const { name, count, groups, flows } = catalog(brand);
  return (
    <main className={styles.directory} id="top">
      <Breadcrumbs items={[{ name, path: brandPath(brand) }]} />
      <header className={styles.heading}>
        <h1>{name} 产品目录</h1>
        <p>共 {count} 款。按用途查找产品，点开查看适用材质、完整用量和施工说明。</p>
      </header>
      <div className={styles.layout}>
        <nav className={styles.index} aria-label="按用途查找">
          {groups.map(({ id, name, items }) => (
            <a key={id} href={`#${id}`}>{name} <span>{items.length}</span></a>
          ))}
          {flows.length > 0 && <a href="#flows">流程与组合 <span>{flows.length}</span></a>}
        </nav>
        <div>
          {groups.map(({ id, name, items }) => (
            <section key={id} id={id} className={styles.section}>
              <h2>{name} <a href="#top">返回目录 ↑</a></h2>
              <ul>
                {items.map((p) => (
                  <li key={p.id}>
                    {/* 从目录直接打开独立页，避免预取整组详情或依赖列表的弹窗。 */}
                    <a className={styles.entry} href={`/p/${p.id}`}>
                      <strong>{productLabel(p)}</strong>
                      <span>{p.type}</span>
                      {p.hazard ? (
                        <span className={styles.warning}>查看安全提示<br />含{p.hazard}</span>
                      ) : (
                        <span className={styles.amount}>
                          <small>{p.ratio.context}</small>
                          <b>{p.ratio.value}</b>
                        </span>
                      )}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {flows.length > 0 && (
            <section id="flows" className={styles.section}>
              <h2>流程与组合 <a href="#top">返回目录 ↑</a></h2>
              <ul>
                {flows.map((f) => (
                  <li key={f.id}>
                    <a className={styles.flow} href={flowHref(f)}>
                      <span>{f.kind === 'combo' ? '产品组合' : '洗车流程'}</span>
                      <strong>{f.name}</strong>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
