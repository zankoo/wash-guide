'use client';

import { createContext, use, useDeferredValue, useMemo, type ReactNode } from 'react';
import { indexProducts, type ProductItem, type ProductSummary, type FlowItem, type ProductChip } from '@/lib/catalog';
import { selectCatalog } from '@/lib/catalog-results';
import { useFavorites } from '@/lib/favorites';
import { useFilters } from './filter-state';

interface CatalogData {
  products: ProductItem[];
  flows: FlowItem[];
  chips: ReadonlyMap<string, ProductChip>;
}

type CatalogResults = ReturnType<typeof selectCatalog> & {
  firstProduct: (input: string) => ProductItem | undefined;
};

const Data = createContext<CatalogData | null>(null);
const Results = createContext<CatalogResults | null>(null);

interface CatalogProps {
  products: ProductSummary[];
  flows: FlowItem[];
  chips?: ProductChip[];
  children: ReactNode;
}

export function CatalogProvider({ products: summaries, flows, chips, children }: CatalogProps) {
  const products = useMemo(() => indexProducts(summaries), [summaries]);
  const chipById = useMemo(() => new Map(chips?.map((p) => [p.id, p])), [chips]);
  const filters = useFilters();
  const favorites = useFavorites();
  const query = useDeferredValue(filters.query.trim());
  const result = selectCatalog(products, flows, { ...filters, query }, favorites);

  // 列表可以延后渲染，回车必须按此刻的输入选择。仅在两者不同步时额外计算一次。
  function firstProduct(input: string) {
    const current = input.trim();
    if (!current) return undefined;
    const selection = current === query ? result : selectCatalog(products, [], { ...filters, query: current }, favorites);
    return selection.productGroups[0]?.items[0];
  }

  return (
    <Data value={{ products, flows, chips: chipById }}>
      <Results value={{ ...result, firstProduct }}>{children}</Results>
    </Data>
  );
}

export function useCatalogData() {
  const value = use(Data);
  if (!value) throw new Error('useCatalogData requires CatalogProvider');
  return value;
}

export function useCatalogResults() {
  const value = use(Results);
  if (!value) throw new Error('useCatalogResults requires CatalogProvider');
  return value;
}
