import { fold } from '../lib/search.ts';
import type { ProductSummary } from '../lib/catalog';
import { cardRatio } from './card-ratio.ts';
import { cautionTexts } from './cautions.ts';
import { materialsOf } from './materials.ts';
import { phDisplay, phEvidenceNotes, phText } from './ph.ts';
import { TOOL_NAME } from './tools.ts';
import type { Product, Subcategory } from './types';

/** 产品图全部是 public/img 下的本地 webp（720×720 白底） */
export function imageSrc(p: Product): string | undefined {
  return p.image === null ? undefined : p.image ?? `/img/${p.id}.webp`;
}

export function dilutionTexts(p: Product): string[] {
  return p.dilutions.flatMap(({ scene, originalText, tool }) => [scene, originalText, TOOL_NAME[tool]]);
}

/** 构建时从完整资料提取的检索词。其余字段由列表投影构建索引。 */
function productKeywords(p: Product): string {
  return fold([
    phText(p) ?? '', ...dilutionTexts(p), ...cautionTexts(p.cautions),
    ...p.notes, ...phEvidenceNotes(p.ph),
  ].join(' '));
}

/** 按子分类和组内顺序生成可单独缓存的列表，不把完整产品资料引入客户端。 */
export function summarizeProducts(subcategories: Subcategory[], getProduct: (id: string) => Product): ProductSummary[] {
  return subcategories.flatMap(({ id: sub, ids }) => ids.map((id) => {
    const p = getProduct(id);
    return {
      id: p.id, brand: p.brand, category: p.category, sub,
      name: p.name, ...(p.code ? { code: p.code } : {}), type: p.type, image: imageSrc(p),
      materials: materialsOf(p), materialText: p.materials.originalText, keywords: productKeywords(p),
      ratio: cardRatio(p), ph: phDisplay(p), hazard: p.hazard?.ingredient,
    };
  }));
}
