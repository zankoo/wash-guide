import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { CatalogProvider } from '@/components/catalog-state';
import { FlowCard } from '@/components/flow-card';
import { BRAND, FLOWS, FLOW_BY_ID } from '@/data';
import { flowChips } from '@/data/catalog';
import { flowView } from '@/data/flow-view';
import { brandPath } from '@/lib/brand-path';
import { flowPath } from '@/lib/flow-path';
import { pageMetadata } from '@/lib/seo';

export function generateStaticParams() {
  return FLOWS.filter((f) => f.kind === 'off').map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<'/flows/[id]'>): Promise<Metadata> {
  const f = FLOW_BY_ID.get((await params).id);
  if (!f || f.kind !== 'off') return {};
  const name = `${BRAND[f.brand]} ${f.name}`;
  return pageMetadata({
    path: flowPath(f),
    title: `${name} · 施工步骤`,
    description: `${name}。${f.summary}`,
  });
}

/** 基础流程和对应的替换、追加步骤合在一页，避免单个追加步骤脱离上下文。 */
export default async function FlowPage({ params }: PageProps<'/flows/[id]'>) {
  const f = FLOW_BY_ID.get((await params).id);
  if (!f || f.kind !== 'off') notFound();
  const combos = FLOWS.filter((item) => item.kind === 'combo' && item.base === f.id);
  return (
    <main className="page-detail flow-guide">
      <Breadcrumbs
        items={[
          { name: '洗车流程', path: '/flows' },
          { name: f.name, path: flowPath(f) },
        ]}
        action={{ name: `${BRAND[f.brand]} 产品`, path: brandPath(f.brand) }}
      />
      <CatalogProvider products={[]} flows={[]} chips={flowChips([f, ...combos])}>
        <FlowCard f={flowView(f)} standalone />
        {combos.length > 0 && (
          <>
            <h2>可选产品组合</h2>
            <p>以下组合会替换或补充上面的步骤，按需要选择。</p>
            {combos.map((combo) => <FlowCard key={combo.id} f={flowView(combo)} standalone />)}
          </>
        )}
      </CatalogProvider>
    </main>
  );
}
