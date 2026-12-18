'use client';

import { useRouter } from 'next/navigation';
import { useEffect, ViewTransition, type ReactNode } from 'react';
import { MATERIAL_NAME } from '@/data/materials';
import { productSummaries } from '@/data/product-summaries';
import { NAVIGATION } from '@/data/subcategories';
import { BRAND, CAT_NAME } from '@/data/taxonomy';
import type { CategoryId } from '@/data/types';
import type { ProductItem } from '@/lib/catalog';
import { suggestions } from '@/lib/search';
import { useGuide } from './guide-state';
import { useFilters } from './filter-state';
import { CatalogProvider, useCatalogData, useCatalogResults } from './catalog-state';
import { ProductCard } from './product-card';
import { measureSectionHeader } from './sticky-height';

/** 服务端和浏览器使用同一份列表，HTML 和 RSC 不再重复内联全部检索资料。 */
export function ProductCatalog({ children }: { children: ReactNode }) {
  return <CatalogProvider products={productSummaries} flows={[]}>{children}</CatalogProvider>;
}

/** 折叠时最多挂载四张卡片，CSS 根据实际列数展示一行。 */
const PEEK = 4;

function ProductGrid({ items, mode = '', first }: {
  items: ProductItem[];
  mode?: '' | 'peek' | 'results';
  first: boolean;
}) {
  const { favoriteIds } = useCatalogResults();
  const visible = mode === 'peek' ? items.slice(0, PEEK) : items;
  return (
    <div className={mode ? `grid ${mode}` : 'grid'}>
      {visible.map((p, i) => (
        <ProductCard key={p.id} p={p} favorite={favoriteIds.has(p.id)} eager={first && i === 0} />
      ))}
    </div>
  );
}

/** 只有完整目录显示子分类与折叠按钮，筛选和搜索结果直接平铺。 */
function ProductSection({ category, name, items, first, browsing, searching }: {
  category: CategoryId;
  name: string;
  items: ProductItem[];
  first: boolean;
  browsing: boolean;
  searching: boolean;
}) {
  const { expanded, setExpanded, jumpTo } = useGuide();
  const collapsible = browsing && items.length > PEEK;
  const collapsed = collapsible && !expanded.has(category);
  const subs = browsing ? NAVIGATION.filter((s) => s.category === category) : [];
  const showNav = subs.length > 1;

  return (
    <section className="sec" id={`cat-${category}`}>
      <div className="sec-h" ref={browsing ? measureSectionHeader : undefined}>
        <h2>{name}</h2>
        <span className="n">{items.length} 款</span>
        {showNav && (
          <nav className="subnav" aria-label={`${name}子分类`}>
            {subs.map((s) => (
              <a
                key={s.id}
                href={`#sub-${s.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  jumpTo(`sub-${s.id}`, category);
                }}
              >
                {s.name}<small>{s.count}</small>
              </a>
            ))}
          </nav>
        )}
        {collapsible && (
          <button
            type="button"
            className="sec-more"
            aria-expanded={!collapsed}
            onClick={() => {
              setExpanded(category, collapsed);
              if (!collapsed) jumpTo(`cat-${category}`);
            }}
          >
            {collapsed ? '展开全部' : '收起'}
          </button>
        )}
      </div>
      {browsing && !collapsed ? subs.map((sub, i) => (
        <div className="subgrp" key={sub.id} id={`sub-${sub.id}`}>
          {showNav && <h3 className="sub-h">{sub.name}<small>{sub.count}</small></h3>}
          <ProductGrid items={items.filter((p) => p.sub === sub.id)} first={first && i === 0} />
        </div>
      )) : (
        <ProductGrid items={items} first={first} mode={collapsed ? 'peek' : searching ? 'results' : ''} />
      )}
    </section>
  );
}

function ResultSummary() {
  const { category, material, setCategory } = useFilters();
  const { products, productGroups, matchedProducts, query } = useCatalogResults();
  if (!query) {
    return material && <p className="found" role="status">只显示官方写明可用于「{MATERIAL_NAME[material]}」的产品</p>;
  }
  const scope = category === 'fav' ? '常用' : category && CAT_NAME[category];
  return (
    <p className="found" role="status">
      {scope && `在「${scope}」中`}找到 {products.length} 款与「{query}」相关的产品
      {scope ? (
        <button type="button" className="scope-clear" onClick={() => setCategory('')}>
          查看全部 {matchedProducts.length} 款
        </button>
      ) : productGroups.length > 1 && '，按分类分组'}
    </p>
  );
}

function EmptyProducts() {
  const { brand, material, category, setCategory, setQuery, clearFilters } = useFilters();
  const { setBrand, setMaterial } = useGuide();
  const { query, relaxed, favoriteTotal } = useCatalogResults();
  if (category === 'fav' && !favoriteTotal) {
    return <p>还没有常用产品。打开产品详情，点「加入常用」，下次在这里就能直接找到。</p>;
  }
  const options = [
    { key: 'category', label: category === 'fav' ? '退出「我的常用」' : `去掉分类「${category && CAT_NAME[category]}」`, count: category && relaxed.category, run: () => setCategory('') },
    { key: 'brand', label: `去掉品牌「${brand && BRAND[brand]}」`, count: brand && relaxed.brand, run: () => setBrand('') },
    { key: 'material', label: `去掉材质「${material && MATERIAL_NAME[material]}」`, count: material && relaxed.material, run: () => setMaterial('') },
    { key: 'query', label: `清空搜索「${query}」`, count: query && relaxed.query, run: () => setQuery('') },
  ].filter((option) => option.count);
  return (
    <>
      <p>{query ? `没有与「${query}」相关的产品` : '没有同时符合这些条件的产品'}</p>
      {options.map(({ key, label, count, run }) => (
        <button type="button" className="scope-clear" key={key} onClick={run}>{label}（{count} 款）</button>
      ))}
      {query && !options.length && (
        <p className="empty-try">
          试试相关用途
          {suggestions(query).map((word) => <button type="button" className="scope-clear" key={word} onClick={() => setQuery(word)}>{word}</button>)}
        </p>
      )}
      <button type="button" className="scope-clear" onClick={clearFilters}>清除全部筛选</button>
    </>
  );
}

export function ProductBrowser() {
  const { brand, material, category } = useFilters();
  const { products: items } = useCatalogData();
  const { productGroups, browsing, query } = useCatalogResults();
  const router = useRouter();

  // 空闲时预取首个详情，顺带加载详情面板脚本。
  const warmId = items[0]?.id;
  useEffect(() => {
    if (!warmId) return;
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1500));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const handle = idle(() => router.prefetch(`/p/${warmId}`));
    return () => cancel(handle);
  }, [router, warmId]);

  const listKey = `${brand}|${material}|${category}|${query ? 'q' : ''}`;
  if (!productGroups.length) {
    return <div className="empty" role="status"><EmptyProducts /></div>;
  }
  return (
    <ViewTransition key={listKey} enter="list-in" exit="list-out" default="none">
      <div>
        <ResultSummary />
        {productGroups.map(({ category, name, items }, i) => (
          <ProductSection key={category} category={category} name={name} items={items} first={i === 0} browsing={browsing} searching={!!query} />
        ))}
      </div>
    </ViewTransition>
  );
}
