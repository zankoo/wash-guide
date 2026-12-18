import products from './generated/products.json' with { type: 'json' };
import flows from './generated/flows.json' with { type: 'json' };
import subcategories from './generated/subcategories.json' with { type: 'json' };
import { productsOfStep, stepsOf } from './records';
import type { FlowEntry, Product, Subcategory } from './types';

export { imageSrc, dilutionTexts } from './product-view';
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

export const SUB_OF = new Map<string, Subcategory>(SUBCATS.flatMap((s) => s.ids.map((id) => [id, s] as const)));

export const flowsUsing = (id: string): FlowEntry[] =>
  FLOWS.filter((f) => stepsOf(f).some((x) => productsOfStep(x).includes(id)));
