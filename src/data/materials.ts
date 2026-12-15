import type { Product } from './types';

/** 材质筛选的固定选项（顺序即显示顺序） */
export const MATERIALS = [
  ['paint', '车漆'],
  ['matte', '哑光漆'],
  ['ppf', '车衣'],
  ['wrap', '改色膜'],
  ['glass', '玻璃'],
  ['plastic', '塑料'],
  ['rubber', '橡胶轮胎'],
  ['wheel', '轮毂'],
  ['metal', '金属镀铬'],
  ['leather', '皮革'],
  ['fabric', '织物地毯'],
  ['alcantara', 'Alcantara'],
] as const;

export type MaterialId = (typeof MATERIALS)[number][0];

export const MATERIAL_NAME = Object.fromEntries(MATERIALS) as Record<MaterialId, string>;

// 原文只负责展示和检索。构建时已验证 include、exclude 互斥且没有重复。
export function materialsOf(p: Pick<Product, 'materials'>): MaterialId[] {
  return p.materials.include;
}
