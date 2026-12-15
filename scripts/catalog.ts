import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ZodType } from 'zod';
import { productsOfStep, stepsOf } from '../src/data/records.ts';
import { flowsFile, productsFile, subcategoriesFile } from '../src/data/schema.ts';
import { BRANDS } from '../src/data/taxonomy.ts';
import type { BrandId, FlowEntry, Product, Subcategory } from '../src/data/types.ts';

export const catalogDir = fileURLToPath(new URL('../catalog/', import.meta.url));

function read<T>(path: string, schema: ZodType<T>): T {
  let data: unknown;
  try {
    data = JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    throw new Error(`${path}: ${(error as Error).message}`);
  }
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  const issues = result.error.issues.map(({ path, message }) => `  ${path.join('.')}: ${message}`);
  throw new Error([path, ...issues].join('\n'));
}

function readBrand(dir: string) {
  const { brand, products } = read(join(dir, 'products.json'), productsFile);
  const group = read(join(dir, 'flows.json'), flowsFile);
  if (brand !== group.brand) throw new Error(`${dir}: products.json 与 flows.json 的品牌不一致`);
  return { ...group, products };
}

export interface Catalog {
  products: Product[];
  flows: FlowEntry[];
  subcategories: Subcategory[];
}

/** 顺序由品牌表、子分类表及产品的 order 决定，不依赖文件系统返回目录的顺序。 */
export function readCatalog(dir = catalogDir): Catalog {
  const groups = new Map<BrandId, ReturnType<typeof readBrand>>();
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
    const group = readBrand(join(dir, entry.name));
    if (groups.has(group.brand)) throw new Error(`${entry.name}: 品牌 ${group.brand} 重复`);
    groups.set(group.brand, group);
  }

  const subs = read(join(dir, 'subcategories.json'), subcategoriesFile);
  const navigation = new Map(subs.map((s) => [s.id, { ...s, positions: new Map<number, string>() }]));
  if (navigation.size !== subs.length) throw new Error('subcategories.json: 子分类 ID 重复');

  const products: Product[] = [];
  const ids = new Set<string>();
  const official: FlowEntry[] = [];
  const combos: FlowEntry[] = [];
  for (const brand of BRANDS) {
    const group = groups.get(brand);
    if (!group) throw new Error(`缺少品牌目录 ${brand}`);
    for (const { subcategory, order, ...p } of group.products) {
      if (!p.id.startsWith(`${brand}-`)) throw new Error(`${p.id}: ID 与品牌 ${brand} 不符`);
      if (ids.has(p.id)) throw new Error(`${p.id}: 产品 ID 重复`);
      ids.add(p.id);
      const sub = navigation.get(subcategory);
      if (!sub) throw new Error(`${p.id}: 未知子分类 ${subcategory}`);
      if ((sub.category === 'acc') !== !!p.form) throw new Error(`${p.id}: 仅配件分类必须标明 form`);
      const previous = sub.positions.get(order);
      if (previous) throw new Error(`${p.id}: ${subcategory} 中 order ${order} 与 ${previous} 冲突`);
      sub.positions.set(order, p.id);
      products.push({ ...p, brand, category: sub.category });
    }
    for (const f of group.flows) official.push({ ...f, brand, kind: 'off' });
    for (const c of group.combos) combos.push({ ...c, brand, kind: 'combo' });
  }

  const subcategories = [...navigation.values()].map(({ positions, ...sub }) => {
    if (!positions.size) throw new Error(`${sub.id}: 子分类没有产品`);
    return { ...sub, ids: [...positions].sort(([a], [b]) => a - b).map(([, id]) => id) };
  });
  const flows = [...official, ...combos];
  const flowIds = new Map<string, FlowEntry>();
  for (const flow of flows) {
    if (flowIds.has(flow.id)) throw new Error(`${flow.id}: 流程 ID 重复`);
    flowIds.set(flow.id, flow);
    if (flow.kind === 'combo') {
      const base = flowIds.get(flow.base);
      if (base?.kind !== 'off' || base.brand !== flow.brand) {
        throw new Error(`${flow.id}: 无效的同品牌官方流程 ${flow.base}`);
      }
    }
    for (const step of stepsOf(flow)) {
      for (const id of productsOfStep(step)) {
        if (!ids.has(id)) throw new Error(`${flow.id} / ${step.phase}: 未收录的产品 ${id}`);
      }
    }
  }
  return { products, flows, subcategories };
}
