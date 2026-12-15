import type { Recipe, ToolId } from '../data/types';

// 稀释比例换算：1:10 = 1 份原液 + 10 份水

/** 'auto' 按施工工具取常用水量，数字是用户选定或自定义的水量（ml） */
export type Volume = 'auto' | number;

export const VOLUMES: [Volume, string][] = [
  ['auto', '常用'],
  [300, '300ml'],
  [1000, '1L'],
  [2000, '2L'],
  [10000, '10L'],
];

/** 自定义水量的允许范围：10 ml – 100 L */
export const isVolume = (v: unknown): v is Volume =>
  v === 'auto' || (typeof v === 'number' && Number.isFinite(v) && v >= 10 && v <= 100000);

/** 解析用户输入的水量：「750」「750ml」「1.5L」「1.5 升」都可以，单位缺省为 ml；无效时返回 null */
export function parseWater(input: string): number | null {
  const m = input.trim().replace(/[。．]/g, '.').match(/^(\d+(?:\.\d+)?)\s*(ml|毫升|l|升)?$/i);
  if (!m) return null;
  const ml = /^(l|升)$/i.test(m[2] ?? '') ? Number(m[1]) * 1000 : Number(m[1]);
  return isVolume(ml) ? Math.round(ml) : null;
}

/** 「常用」模式下按施工工具取水量 */
const AUTO_WATER: Partial<Record<ToolId, number>> = { foam: 300, sprayer: 2000, bucket: 10000 };

export function autoWater(tool: ToolId): number {
  return AUTO_WATER[tool] ?? 1000;
}

/** 定量、即用、按说明使用等形式不参与水量换算。区间和选项按原来的顺序返回。 */
export function waterParts(ratio: Recipe): (number | 'neat')[] {
  switch (ratio.kind) {
    case 'neat': return ['neat'];
    case 'ratio': return [ratio.water];
    case 'range': return [ratio.fromWater, ratio.toWater];
    case 'choices': return ratio.water;
    case 'fixedVolume':
    case 'ready':
    case 'dose':
    case 'instruction': return [];
  }
}

/** 水量以 ml 存储，切换单位只改变显示，不把 1049 ml 舍入成 1 L。 */
export function formatWater(ml: number): string {
  return ml >= 1000 ? `${ml / 1000} L` : `${ml} ml`;
}

/** 原液用量按量级取舍精度，任何正数都不会显示为 0。 */
export function formatMl(ml: number): string {
  if (ml > 0 && ml < 0.001) return '< 0.001 ml';
  if (ml < 1) return `${Math.round(ml * 1000) / 1000} ml`;
  if (ml < 10) return `${Math.round(ml * 10) / 10} ml`;
  return formatWater(Math.round(ml));
}

/** 一行对应一个比例端点，UI 无需重新拆解已格式化的字符串。 */
export function conversionLines(ratio: Recipe, tool: ToolId, vol: Volume): string[] {
  if (!isVolume(vol)) return [];
  const water = vol === 'auto' ? autoWater(tool) : vol;
  return waterParts(ratio).map((parts) =>
    parts === 'neat' ? '直接用原液' : `水 ${formatWater(water)} + 原液 ${formatMl(water / parts)}`,
  );
}

/** 按水量换算原液用量，无法换算时返回空串 */
export function convert(ratio: Recipe, tool: ToolId, vol: Volume): string {
  return conversionLines(ratio, tool, vol).join('　～　');
}
