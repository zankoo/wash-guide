import { describe, expect, it } from 'vitest';
import { FLOWS, getProduct, stepsOf } from './index';
import { recipe } from './recipe';
import { dilutionRow, flowRecord } from './schema';

describe('配方录入', () => {
  it('无效份数、范围、定量和未知类型不能进入构建结果', () => {
    const examples = [
      { kind: 'ratio', concentrate: 2, water: 5 },
      { kind: 'range', concentrate: 1, fromWater: 'neat', toWater: 0 },
      { kind: 'choices', concentrate: 1, water: [3] },
      { kind: 'choices', concentrate: 1, water: [5, 10, 5] },
      { kind: 'fixedVolume', concentrateMl: 500, totalMl: 500 },
      { kind: 'fixedVolume', concentrateMl: 0, totalMl: 500 },
      { kind: 'dose', amount: 3, maxAmount: 2, unit: 'cap' },
      { kind: 'dose', amount: 1, unit: 'ml', per: { amount: 0, unit: 'bucket' } },
      { kind: 'dose', amount: 2, unit: 'cap', per: { amount: 1, unit: 'ml' } },
      { kind: 'ready', water: 1 },
      { kind: 'instruction', method: 'other' },
      { kind: 'unparsed' },
    ];
    for (const data of examples) expect(recipe.safeParse(data).success, JSON.stringify(data)).toBe(false);
  });

  it('配比数字、类型、用量单位或水量与原文冲突时标出字段', () => {
    const invalid = [
      ['1:10', { kind: 'ratio', concentrate: 1, water: 100 }],
      ['1:2 – 1:10', { kind: 'choices', concentrate: 1, water: [2, 10] }],
      ['1:300 – 1:150', { kind: 'range', concentrate: 1, fromWater: 150, toWater: 300 }],
      ['原液', { kind: 'ready' }],
      ['1:5', { kind: 'instruction', method: 'label' }],
      ['2 滴', { kind: 'dose', amount: 2, unit: 'spray' }],
      ['4 瓶盖 / 8 L 水（约 1:300）', { kind: 'dose', amount: 4, unit: 'cap', per: { amount: 8, unit: 'bucket' } }],
      ['40 ml 原液 + 水至 500 ml', { kind: 'fixedVolume', concentrateMl: 40, totalMl: 540 }],
    ];
    for (const [originalText, ratio] of invalid) {
      const result = dilutionRow.safeParse({ scene: '常规', tool: 'none', originalText, ratio });
      expect(result.error?.issues[0].path, String(originalText)).toEqual(['originalText']);
    }
  });

  it('每个端点可以分别带注释，未标注的第三个端点会引发错误', () => {
    const row = { scene: '手洗', tool: 'bucket', originalText: '1:25（最浓）– 1:50（最稀）',
      ratio: { kind: 'range', concentrate: 1, fromWater: 25, toWater: 50 } };
    expect(dilutionRow.safeParse(row).success).toBe(true);
    expect(dilutionRow.safeParse({ ...row, originalText: row.originalText + ' – 1:100' }).success).toBe(false);
  });

  it('区分 VDA 浓度上限、最稀配比和常规配比', () => {
    const limit = getProduct('K-green-star').dilutions.find((d) => d.role === 'limit')!;
    expect(limit.ratio).toEqual({ kind: 'ratio', concentrate: 1, water: 3, bound: 'minWater' });
    const max = getProduct('L-semper').dilutions.find((d) => d.scene === '最高稀释')!;
    expect(max.ratio).toMatchObject({ kind: 'ratio', water: 1500, bound: 'maxWater' });
    expect(dilutionRow.safeParse({ ...max, role: 'limit' }).success).toBe(false);
  });

  it('定量保留附加剂、次数、容器体积与区间', () => {
    expect(getProduct('K-gsf').dilutions.at(-1)?.ratio).toEqual({
      kind: 'dose', amount: 10, maxAmount: 30, unit: 'ml', additive: 'Green Star',
    });
    expect(getProduct('P-frostbite').dilutions[0].ratio).toEqual({
      kind: 'dose', amount: 2, maxAmount: 3, unit: 'oz', per: { amount: 32, unit: 'containerOz' },
    });
  });
});

describe('流程中的复合配方', () => {
  const ratios = FLOWS.flatMap(stepsOf).flatMap((s) => [s, ...(s.variants ?? [])]).map((s) => s.ratio);
  const parts = (prefix: string) => ratios.find((r) => r?.originalText.startsWith(prefix))!.parts;

  it('同一步骤按产品、季节或工具分别保留配比，括号里的另一场景不会丢失', () => {
    expect(parts('轮毂 1:3–1:10')).toMatchObject([
      { context: '轮毂', recipe: { kind: 'range', fromWater: 3, toWater: 10 } },
      { context: '冬', tool: 'foam', recipe: { kind: 'ratio', water: 5 } },
      { context: '夏', tool: 'foam', recipe: { kind: 'ratio', water: 10 } },
    ]);
    expect(parts('RENOVA 1:200')).toMatchObject([
      { context: 'RENOVA', recipe: { water: 200 } },
      { context: 'RENOVA · 深度清洁', recipe: { water: 50 } },
      { context: 'SÀTINO', recipe: { water: 60 } },
    ]);
    expect(parts('ICP 1:3')).toMatchObject([
      { recipe: { kind: 'choices', water: [3, 1, 'neat'] } },
      { recipe: { kind: 'ratio', water: 5 } },
    ]);
  });

  it('桶洗的瓶盖用量独立于 PA 壶配比，近似值不能增加额外配方', () => {
    expect(parts('PA壶 1:10 · 桶洗')).toMatchObject([
      { tool: 'foam', recipe: { water: 10 } },
      { tool: 'bucket', recipe: { kind: 'dose', amount: 3, unit: 'cap', per: { amount: 10, unit: 'waterL' } } },
    ]);
    expect(parts('4 瓶盖 / 8 L')).toHaveLength(1);
  });

  it('步骤和变体拒绝空配方、错误配比或混入普通字符串', () => {
    const flow = {
      id: 'f-example', name: '测试流程', summary: '检查配方', scene: 'daily', tags: [], notes: [],
      url: 'https://example.com/flow',
    };
    for (const ratio of [
      '1:10',
      { originalText: '1:10', parts: [] },
      { originalText: '1:5', parts: [{ recipe: { kind: 'ratio', concentrate: 1, water: 50 } }] },
      { originalText: '4 瓶盖 / 8 L', parts: [{ recipe: { kind: 'dose', unit: 'cap', amount: 3 } }] },
    ]) {
      for (const step of [{ phase: '预洗', ratio }, { phase: '手洗', variants: [{ name: '方案一', ratio }] }]) {
        expect(flowRecord.safeParse({ ...flow, steps: [step] }).success).toBe(false);
      }
    }
  });
});
