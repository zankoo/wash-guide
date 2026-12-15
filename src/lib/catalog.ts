import type { CardRatio } from '../data/card-ratio';
import type { PhDisplay } from '../data/ph';
import type { MaterialId } from '../data/materials';
import { NAVIGATION } from '../data/subcategories';
import { BRAND, CAT_EN, CAT_NAME } from '../data/taxonomy';
import type { BrandId, CategoryId, SceneId } from '../data/types';
import { codeTokens, fold, initials, type RankFields } from './search';

/** 仅用于列表展示与本地检索；不包含完整施工步骤、SDS 或证据对象。 */
interface ProductInfo {
  id: string; brand: BrandId; category: CategoryId; sub: string;
  name: string; code?: string; type: string; image?: string;
  materials: MaterialId[];
  ratio: CardRatio;
  ph: PhDisplay;
  hazard?: string;
}

// 页面只传一次展示字段，另带不能从卡片恢复的材质原文和附加检索词。
export interface ProductSummary extends ProductInfo {
  materialText: string;
  keywords: string;
}

export interface ProductItem extends ProductInfo {
  text: string;
  rank: RankFields;
}

/** 每批目录只建一次索引，输入时不重新切词，也不传输重复的名称、型号和分类。 */
export function indexProducts(summaries: readonly ProductSummary[]): ProductItem[] {
  const subNames = new Map(NAVIGATION.map(({ id, name }) => [id, name]));
  return summaries.map(({ materialText, keywords, ...p }) => {
    const sub = subNames.get(p.sub) ?? '';
    const category = CAT_NAME[p.category];
    const codes = codeTokens(p.code);
    const prefix = fold([p.name, ...codes, p.type, materialText, category, CAT_EN[p.category], sub, BRAND[p.brand]].join(' '));
    return {
      ...p,
      text: `${prefix} ${keywords}`,
      rank: {
        name: fold(p.name),
        ...(codes.length ? { codes } : {}),
        type: fold(p.type),
        tags: fold([sub, category, materialText].join(' ')),
        abbr: initials(p.name),
      },
    };
  });
}

export interface FlowItem {
  id: string; brand: BrandId; scene: SceneId; kind: 'off' | 'combo';
  name: string; text: string; abbr: string[];
}
export type { FlowView } from '../data/flow-view';

export type ProductChip = Pick<ProductItem, 'id' | 'name' | 'code' | 'brand' | 'image'>;

/** 名称中已有独立型号时不重复标注。Po 只是 Pol Star 的开头，H9.02 则是完整型号。 */
export function codeForLabel({ name, code }: Pick<ProductItem, 'name' | 'code'>): string | undefined {
  if (!code) return undefined;
  const tokens = new Set(name.match(/[a-z0-9]+(?:\.[a-z0-9]+)*\+?/gi));
  return code.split(/\s*\/\s*/).every((part) => tokens.has(part)) ? undefined : code;
}
