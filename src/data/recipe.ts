import { z } from 'zod';
import { waterParts } from '../lib/dilution.ts';
import { TOOL_NAME, type ToolId } from './tools.ts';

export const tool = z.enum(Object.keys(TOOL_NAME) as ToolId[]);
const water = z.int().positive();
const endpoint = z.union([water, z.literal('neat')]);
const quantity = z.number().positive();
const concentrate = z.literal(1);

// 1:x 表示 1 份原液加 x 份水。区间按资料给出的方向保存，不按数值重排。
export const recipe = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('ready') }),
  z.strictObject({ kind: z.literal('neat') }),
  z.strictObject({
    kind: z.literal('ratio'), concentrate, water,
    bound: z.enum(['minWater', 'maxWater']).optional(),
  }),
  z.strictObject({
    kind: z.literal('range'), concentrate, fromWater: endpoint, toWater: endpoint,
  }).refine((r) => r.fromWater !== r.toWater, '区间端点不能相同'),
  z.strictObject({
    kind: z.literal('choices'), concentrate,
    water: z.array(endpoint).min(2).refine((xs) => new Set(xs).size === xs.length, '备选配比重复'),
  }),
  z.strictObject({
    kind: z.literal('fixedVolume'), concentrateMl: quantity, totalMl: quantity,
  }).refine((r) => r.totalMl > r.concentrateMl, '成品总量应大于原液量'),
  z.strictObject({
    kind: z.literal('dose'),
    amount: quantity,
    maxAmount: quantity.optional(),
    unit: z.enum(['drop', 'spray', 'cap', 'ml', 'oz']),
    per: z.strictObject({
      amount: quantity,
      unit: z.enum(['waterL', 'bucket', 'application', 'containerOz', 'fabricKg', 'minute', 'car', 'wheel']),
    }).optional(),
    approximate: z.literal(true).optional(),
    additive: z.string().regex(/\S/).optional(),
  }).refine((d) => d.maxAmount === undefined || d.maxAmount > d.amount, '用量上限应大于下限')
    .refine((d) => !(d.additive && d.per), '预混液追加剂量不能同时指定用量基准'),
  z.strictObject({
    kind: z.literal('instruction'),
    method: z.enum([
      'onWetMitt', 'bottleScale', 'wetSand', 'label', 'wholeContainer', 'adjustPremix', 'userDefined', 'rinseBucket',
    ]),
  }),
]);

export type Recipe = z.infer<typeof recipe>;

const endpointLabel = (n: number | 'neat') => n === 'neat' ? '原液' : `1:${n}`;
const unitLabel = { cap: '瓶盖', drop: '滴', spray: '喷', ml: 'ml', oz: 'oz' } as const;

type Dose = Extract<Recipe, { kind: 'dose' }>;

function doseLabel({ amount, maxAmount, unit, per, approximate, additive }: Dose): string {
  const value = maxAmount === undefined ? amount : `${amount}–${maxAmount}`;
  const dose = `${approximate ? '约' : ''}${value}${unitLabel[unit]}`;
  if (additive) return `预混液中另加${dose}${additive.replace(/\s/g, '')}`;
  if (!per) return dose;
  const n = per.amount === 1 ? '' : per.amount;
  switch (per.unit) {
    case 'waterL': return `${dose}/${per.amount}L水`;
    case 'bucket': return `${dose}/${per.amount}桶水`;
    case 'containerOz': return `${dose}/${per.amount}oz壶`;
    case 'application': return `${dose}/${n}次`;
    case 'minute': return `${dose}/${n}min`;
    case 'fabricKg': return `每${n}kg布${dose}`;
    case 'car': return `每${n}车${dose}`;
    case 'wheel': return `每${n}只${dose}`;
  }
}

/** 只在录入时核对主句，不根据原文推导配方。括号里的近似值、示例及作用时间不参与换算。 */
export function matchesProductLabel(r: Recipe, originalText: string): boolean {
  const main = originalText.replace(/[（(][^（）()]*[）)]/g, '').replace(/\s/g, '');
  switch (r.kind) {
    case 'ready': return main === '即用';
    case 'neat': return main === '原液';
    case 'ratio': {
      const label = endpointLabel(r.water);
      return main === label || (r.bound === 'maxWater' && main === `最稀${label}`)
        || (r.bound === 'minWater' && main === `最浓${label}`);
    }
    case 'range': return main === `${endpointLabel(r.fromWater)}–${endpointLabel(r.toWater)}`;
    case 'choices': return main === r.water.map(endpointLabel).join('/');
    case 'fixedVolume': return main === `${r.concentrateMl}ml原液+水至${r.totalMl}ml`;
    case 'dose': return main === doseLabel(r);
    case 'instruction': return !/原液|即用|[:：]|\d/.test(main);
  }
}

/** 流程按配方顺序核对比例。瓶盖用量后的近似值不算独立配比，括号内的另一场景仍需列入。 */
export function matchesFlowLabel(recipes: Recipe[], originalText: string): boolean {
  const compact = originalText.replace(/\s/g, '').replace(/（约1:\d+）/g, '');
  const stated = compact.match(/\d+(?:\.\d+)?:\d+(?:\.\d+)?|原液|即用/g) ?? [];
  for (const r of recipes) {
    if (r.kind === 'dose') {
      // 流程行常省略「水」「预混液中另加」，或将「每车」写成「整车」。
      const dose = doseLabel(r).replace(/^预混液中另加/, '').replace(/L水$/, 'L');
      if (!compact.replace('整车', '每车').includes(dose)) return false;
    }
    if (r.kind === 'fixedVolume' && !compact.includes(`${r.concentrateMl}ml原液+水至${r.totalMl}ml`)) return false;
    if (r.kind === 'range' && !compact.includes(`${endpointLabel(r.fromWater)}–${endpointLabel(r.toWater)}`)) return false;
  }
  const expected = recipes.flatMap((r) => {
    if (r.kind === 'ready') return ['即用'];
    if (r.kind === 'fixedVolume') return ['原液'];
    return waterParts(r).map(endpointLabel);
  });
  return stated.join() === expected.join();
}
