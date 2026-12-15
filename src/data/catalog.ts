import {
  PRODUCTS, FLOWS, PRODUCT_RANK, SUB_OF, imageSrc, cardRatio, phDisplay, materialsOf,
  productKeywords, flowSearchText, flowInitials,
} from './index';
import { indexProducts, type ProductSummary, type FlowItem } from '../lib/catalog';

/** 仅由服务端页面引用。客户端不导入完整的产品数据库。 */
export const productSummaries: ProductSummary[] = PRODUCTS
  .toSorted((a, b) => PRODUCT_RANK.get(a.id)! - PRODUCT_RANK.get(b.id)!)
  .map((p) => ({
    id: p.id, brand: p.brand, category: p.category, sub: SUB_OF.get(p.id)!.id,
    name: p.name, ...(p.code ? { code: p.code } : {}), type: p.type, image: imageSrc(p),
    materials: materialsOf(p), materialText: p.materials.originalText, keywords: productKeywords(p),
    ratio: cardRatio(p), ph: phDisplay(p), hazard: p.hazard?.ingredient,
  }));

/** 供 Node 侧校验复用。页面只传 productSummaries。 */
export const productItems = /* @__PURE__ */ indexProducts(productSummaries);

export const flowItems: FlowItem[] = FLOWS.map((f) => ({
  id: f.id, brand: f.brand, scene: f.scene, kind: f.kind, name: f.name,
  text: flowSearchText(f), abbr: flowInitials(f),
}));
