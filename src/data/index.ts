import products from './generated/products.json' with { type: 'json' };
import flows from './generated/flows.json' with { type: 'json' };
import subcategories from './generated/subcategories.json' with { type: 'json' };
import { productsOfStep, stepsOf } from './records';
import { TOOL_NAME } from './tools';
import { SCENE_NAME } from './taxonomy';
import type { FlowEntry, Product, Subcategory } from './types';
import { phEvidenceNotes, phText } from './ph';
import { cautionTexts } from './cautions';
import { codeTokens, fold, initials } from '../lib/search';

export * from './materials';
export * from './records';
export * from './tools';
export * from './card-ratio';
export * from './taxonomy';
export * from './sds-sources';
export * from './ph';
export * from './cautions';
export type * from './types';

/** JSON 已在生成时校验；类型收窄只发生在导入边界。 */
export const PRODUCTS = products as Product[];
export const FLOWS = flows as FlowEntry[];
export const SUBCATS = subcategories as Subcategory[];

export const PRODUCT_BY_ID = new Map(PRODUCTS.map((p) => [p.id, p]));
export const FLOW_BY_ID = new Map(FLOWS.map((f) => [f.id, f]));

export function getProduct(id: string): Product {
  const p = PRODUCT_BY_ID.get(id);
  if (!p) throw new Error(`Unknown product id: ${id}`);
  return p;
}

/** 产品图全部是 public/img 下的本地 webp（720×720 白底） */
export function imageSrc(p: Product): string | undefined {
  return p.image === null ? undefined : p.image ?? `/img/${p.id}.webp`;
}

export const SUB_OF = new Map<string, Subcategory>(SUBCATS.flatMap((s) => s.ids.map((id) => [id, s] as const)));

/** 产品在页面上的排序位置：子分类顺序 → 子分类内顺序 */
export const PRODUCT_RANK = new Map(SUBCATS.flatMap((s) => s.ids).map((id, i) => [id, i]));

export const flowsUsing = (id: string): FlowEntry[] =>
  FLOWS.filter((f) => stepsOf(f).some((x) => productsOfStep(x).includes(id)));

export function dilutionTexts(p: Product): string[] {
  return p.dilutions.flatMap(({ scene, originalText, tool }) => [scene, originalText, TOOL_NAME[tool]]);
}

/** 只由服务端从完整资料提取的检索词。其余字段由列表投影构建索引。 */
export function productKeywords(p: Product): string {
  return fold([
    phText(p) ?? '', ...dilutionTexts(p), ...cautionTexts(p.cautions),
    ...p.notes, ...phEvidenceNotes(p.ph),
  ].join(' '));
}

/** 流程按首字母与产品官方缩写搜索（搜 vb / s0.02 找到对应流程） */
export function flowInitials(f: FlowEntry): string[] {
  const products = stepsOf(f).flatMap((x) => productsOfStep(x).map(getProduct));
  const names = [f.en ?? '', ...products.map((p) => p.name)];
  return [...new Set([...names.flatMap(initials), ...products.flatMap((p) => codeTokens(p.code))])];
}

export function flowSearchText(f: FlowEntry): string {
  return fold([
    f.name, f.en ?? '', f.summary, SCENE_NAME[f.scene], ...f.tags, ...f.notes,
    f.kind === 'combo' ? f.at : '', f.branch?.name ?? '',
    ...stepsOf(f).flatMap((x) => [
      x.phase, x.ratio?.originalText ?? '', x.how ?? '', ...(x.extras ?? []),
      ...(x.variants ?? []).flatMap((v) => [v.name, v.ratio?.originalText ?? '', v.how ?? '']),
      ...productsOfStep(x).map((id) => {
        const p = getProduct(id);
        return [p.name, ...codeTokens(p.code), p.type].join(' ');
      }),
    ]),
  ].join(' '));
}
