import { CATS } from '../data/taxonomy';
import type { ProductItem, FlowItem } from './catalog';
import type { Filters } from './filters';
import { matchesQuery, prepareQuery, relevance } from './search';

function counts<T>(items: T[], key: (item: T) => string) {
  const result: Record<string, number> = { '': items.length };
  for (const item of items) result[key(item)] = (result[key(item)] ?? 0) + 1;
  return result;
}

/** 选了会一款都没有的选项变淡且不可点；已选中的和「全部」始终可点，用来取消 */
export function isDead(count: number | undefined, selected: boolean, isAll: boolean): boolean {
  return !count && !selected && !isAll;
}

type Search = ReturnType<typeof prepareQuery> | null;

/** 组内按分数降序，同分保持目录顺序。组间比较各自最高分，同分保持分类顺序。 */
function groupProducts(items: ProductItem[], query: Search) {
  const groups = CATS.map(([category, name]) => ({ category, name, top: 0, items: [] as ProductItem[] }));
  const byCategory = new Map(groups.map((group) => [group.category, group]));
  if (!query) {
    for (const item of items) byCategory.get(item.category)!.items.push(item);
    return groups.filter((group) => group.items.length);
  }
  const ranked = items.map((item) => ({ item, score: relevance(item.rank, query) }));
  for (const { item, score } of ranked.sort((a, b) => b.score - a.score)) {
    const group = byCategory.get(item.category)!;
    if (!group.items.length) group.top = score;
    group.items.push(item);
  }
  return groups.filter((group) => group.items.length).sort((a, b) => b.top - a.top);
}

/** 每个筛选器的计数只去掉自己的条件。列表、放宽条件提示和目录共用候选集。 */
function selectProducts(products: ProductItem[], filters: Filters, search: Search, favoriteIds: ReadonlySet<string>) {
  const { brand, material, category } = filters;
  const hasBrand = (p: ProductItem) => !brand || p.brand === brand;
  const hasMaterial = (p: ProductItem) => !material || p.materials.includes(material);
  const inCategory = (p: ProductItem) => !category || (category === 'fav' ? favoriteIds.has(p.id) : p.category === category);
  const searched = search ? products.filter((p) => matchesQuery(p.text, search, p.rank.abbr, p.rank.codes)) : products;
  const matched = searched.filter((p) => hasBrand(p) && hasMaterial(p));
  const visible = matched.filter(inCategory);
  const materialBase = searched.filter((p) => hasBrand(p) && inCategory(p));
  const brandBase = searched.filter((p) => hasMaterial(p) && inCategory(p));
  const productCounts = counts(matched, (p) => p.category);
  const materialCounts = counts(materialBase.flatMap((p) => p.materials), (m) => m);
  // 一款产品可有多个材质。「全部」显示产品数，不能累加标签。
  materialCounts[''] = materialBase.length;

  return {
    browsing: !search && !brand && !material && !category,
    productGroups: groupProducts(visible, search),
    products: visible,
    matchedProducts: matched,
    productCounts,
    // 侧栏只在常用范围内收窄分类目录，单选某分类时能跳转到其他分类。
    indexCounts: category === 'fav' ? counts(visible, (p) => p.category) : productCounts,
    subCounts: counts(visible, (p) => p.sub),
    productBrandCounts: counts(brandBase, (p) => p.brand),
    materialCounts,
    favoriteIds,
    favoriteCount: matched.filter((p) => favoriteIds.has(p.id)).length,
    favoriteTotal: products.filter((p) => favoriteIds.has(p.id)).length,
    relaxed: {
      brand: brandBase.length,
      material: materialBase.length,
      category: matched.length,
      query: search ? products.filter((p) => hasBrand(p) && hasMaterial(p) && inCategory(p)).length : visible.length,
    },
  };
}

function selectFlows(flows: FlowItem[], { brand, scene }: Filters, search: Search) {
  const hasBrand = (f: FlowItem) => !brand || f.brand === brand;
  const inScene = (f: FlowItem) => !scene || f.scene === scene;
  const searched = search ? flows.filter((f) => matchesQuery(f.text, search, f.abbr)) : flows;
  const brandBase = searched.filter(inScene);
  const sceneBase = searched.filter(hasBrand);
  const visible = sceneBase.filter(inScene);
  return {
    flows: visible,
    flowSceneCounts: counts(sceneBase, (f) => f.scene),
    flowBrandCounts: counts(brandBase, (f) => f.brand),
    flowRelaxed: {
      brand: brandBase.length,
      scene: sceneBase.length,
      query: search ? flows.filter((f) => hasBrand(f) && inScene(f)).length : visible.length,
    },
  };
}

/** 列表、目录、键盘导航共用一份结果和排序规则。 */
export function selectCatalog(products: ProductItem[], flows: FlowItem[], filters: Filters, favorites: readonly string[]) {
  const query = filters.query.trim();
  const search = query ? prepareQuery(query) : null;
  return {
    query,
    ...selectProducts(products, filters, search, new Set(favorites)),
    ...selectFlows(flows, filters, search),
  };
}
