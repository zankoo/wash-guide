import { getProduct, type FlowEntry } from './index';
import { indexProducts } from '../lib/catalog';
import { chipsFor } from './flow-view';
import { productSummaries } from './product-summaries';

export { productSummaries };
export { flowItems } from './flow-list';

export const productItems = /* @__PURE__ */ indexProducts(productSummaries);

export function flowChips(flows: readonly FlowEntry[]) {
  return chipsFor(flows, getProduct);
}
