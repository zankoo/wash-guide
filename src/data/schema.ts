/** 仅在构建、资料报告和测试时执行。应用层只导入推导出的类型。 */
import { z } from 'zod';
import { CAUTION_ORDER } from './cautions.ts';
import { MATERIALS } from './materials.ts';
import { matchesFlowLabel, matchesProductLabel, recipe, tool } from './recipe.ts';
import { SDS_R2_ORIGIN, SDS_SOURCES, type SdsSourceId } from './sds-sources.ts';
import { BRANDS, CATS, SCENES } from './taxonomy.ts';

const text = z.string().regex(/\S/, '内容不能为空');
const url = z.url({ protocol: /^https$/ });
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const productId = z.string().regex(/^[A-Z]-[a-z0-9]+(?:-[a-z0-9]+)*$/);
const unique = (xs: unknown[]) => new Set(xs).size === xs.length;

const materialIds = z.array(z.enum(MATERIALS.map(([id]) => id))).refine(unique, '材质标签重复');
const materials = z.strictObject({
  originalText: text, include: materialIds, exclude: materialIds,
}).refine((m) => !m.include.some((id) => m.exclude.includes(id)), '适用与排除的材质不能重叠')
  .refine((m) => m.originalText !== '—' || m.include.length + m.exclude.length === 0, '未列材质时不能指定标签');

export const dilutionRow = z.strictObject({
  scene: text, tool, originalText: text, ratio: recipe, role: z.literal('limit').optional(),
}).refine((d) => matchesProductLabel(d.ratio, d.originalText), {
  path: ['originalText'], message: '配比与展示原文不一致',
}).refine((d) => !d.role || (d.ratio.kind === 'ratio' && d.ratio.bound === 'minWater'),
  '浓度上限必须指定最少兑水份数');

const sds = z.strictObject({
  url, source: z.enum(Object.keys(SDS_SOURCES) as SdsSourceId[]), language: text, version: text.optional(),
  hosting: z.enum(['r2', 'remote']), originalUrl: url.optional(), sha256: z.string().regex(/^[a-f0-9]{64}$/).optional(),
  checkedAt: z.iso.date().optional(), provenanceNote: text.optional(),
});
const hazard = z.strictObject({ ingredient: text, sdsSection: z.literal(3), siteWarning: z.literal(true) });

const ph = z.enum(['alk', 'neu', 'acid']);
const sourceKind = z.enum(['product-page', 'technical-sheet', 'sds', 'korean-registration', 'unrecorded']);
const evidence = z.union([
  z.strictObject({
    kind: z.literal('statement'), source: sourceKind, text, url: url.optional(), registration: text.optional(),
  }),
  z.strictObject({ kind: z.literal('resolution'), rule: z.literal('sds-overrides-na') }),
  z.strictObject({ kind: z.literal('resolution'), rule: z.literal('sds-overrides-category'), previousCategory: ph }),
]);

const productPh = z.strictObject({
  category: ph.or(z.literal('na')), value: text.optional(), basis: z.enum(['raw', '1%']),
  source: z.strictObject({ kind: sourceKind, url: url.optional(), section: z.literal(9).optional() }),
  evidence: z.array(evidence), conflict: z.boolean(), claim: text.optional(),
}).refine((p) => p.category !== 'na' || p.value === undefined, '不适用的 pH 不能带数值');

export const subcategory = z.strictObject({ id: slug, category: z.enum(CATS.map(([id]) => id)), name: text });
export const subcategoriesFile = z.array(subcategory).min(1);

export const productRecord = z.strictObject({
  id: productId, subcategory: slug, order: z.int().positive(), form: z.enum(['tool', 'clay']).optional(),
  name: text, code: text.optional(), type: text, sizes: text,
  image: z.string().regex(/^\/img\/[\w-]+\.webp$/).nullable().optional(),
  materials, dilutions: z.array(dilutionRow), steps: z.array(text), notes: z.array(text),
  cautions: z.array(z.enum(CAUTION_ORDER)).refine(unique, '注意事项重复').optional(),
  url, ph: productPh.optional(), sds: sds.optional(), hazard: hazard.optional(),
}).superRefine(({ id, sds, hazard }, ctx) => {
  const issue = (message: string) => ctx.addIssue({ code: 'custom', path: ['sds'], message });
  if (hazard && !sds) issue('危险品提醒缺少 SDS');
  if (sds?.hosting === 'r2') {
    if (sds.url !== `${SDS_R2_ORIGIN}/${id}.pdf`) issue('R2 文件名必须与产品 ID 一致');
    if (!sds.sha256 || !(sds.originalUrl || sds.provenanceNote)) issue('R2 资料缺少校验值或原始出处');
  } else if (sds?.url.startsWith(`${SDS_R2_ORIGIN}/`)) issue('R2 文件不能标为远程');
});

export const productsFile = z.strictObject({ brand: z.enum(BRANDS), products: z.array(productRecord).min(1) });

// 一个步骤可以同时有不同产品、季节或工具的多项配比，单项内部仍可包含区间或多个备选值。
const flowRatio = z.strictObject({
  originalText: text,
  parts: z.array(z.strictObject({ context: text.optional(), tool: tool.optional(), recipe })).min(1),
}).refine((r) => matchesFlowLabel(r.parts.map((p) => p.recipe), r.originalText), {
  path: ['parts'], message: '流程配比与展示原文不一致',
});
const stepFields = {
  products: z.array(productId).min(1).refine(unique, '步骤中的产品重复').optional(),
  ratio: flowRatio.optional(), pH: ph.optional(), how: text.optional(), src: text.optional(),
};
const variant = z.strictObject({ name: text, ...stepFields });
const step = z.strictObject({
  phase: text, ...stepFields, alt: z.boolean().optional(), extras: z.array(text).min(1).optional(),
  variants: z.array(variant).min(1).optional(),
}).refine((s) => !s.alt || (s.products?.length ?? 0) >= 2, '任选步骤至少需要两个产品');
const steps = z.array(step).min(1);
const flowFields = {
  name: text, en: text.optional(), scene: z.enum(SCENES.map(([id]) => id)),
  tags: z.array(text), summary: text, steps,
  branch: z.strictObject({ name: text, steps }).optional(),
  notes: z.array(text), url,
};
export const flowRecord = z.strictObject({ id: slug.startsWith('f-'), ...flowFields });
export const comboRecord = z.strictObject({ id: slug.startsWith('c-'), ...flowFields, base: slug.startsWith('f-'), at: text });
export const flowsFile = z.strictObject({ brand: z.enum(BRANDS), flows: z.array(flowRecord), combos: z.array(comboRecord) });
