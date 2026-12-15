import { describe, expect, it } from 'vitest';
import { PRODUCTS } from '../data';
import { recipe, type Recipe } from '../data/recipe';
import { autoWater, conversionLines, convert, formatMl, parseWater, waterParts } from './dilution';

const ratio = (water: number): Recipe => ({ kind: 'ratio', concentrate: 1, water });
const range = (fromWater: number | 'neat', toWater: number): Recipe =>
  ({ kind: 'range', concentrate: 1, fromWater, toWater });

describe('waterParts', () => {
  it('区间保留原液端点与从稀到浓的顺序', () => {
    expect(waterParts(range(3, 10))).toEqual([3, 10]);
    expect(waterParts(range('neat', 1))).toEqual(['neat', 1]);
    expect(waterParts(range(300, 150))).toEqual([300, 150]);
  });

  it('多选值分别保留，不能合成连续区间', () => {
    expect(waterParts({ kind: 'choices', concentrate: 1, water: [3, 10, 20] })).toEqual([3, 10, 20]);
    expect(waterParts({ kind: 'choices', concentrate: 1, water: [1, 'neat'] })).toEqual([1, 'neat']);
  });

  it('用量写法（瓶盖 / 滴 / 喷）不换算', () => {
    for (const unit of ['cap', 'drop', 'spray'] as const) {
      expect(waterParts({ kind: 'dose', amount: 2, unit })).toEqual([]);
    }
  });
});

describe('convert', () => {
  it('常用模式按施工工具取水量', () => {
    expect(autoWater('foam')).toBe(300);
    expect(autoWater('sprayer')).toBe(2000);
    expect(autoWater('bucket')).toBe(10000);
    expect(autoWater('sponge')).toBe(1000);
    expect(convert(ratio(10), 'foam', 'auto')).toBe('水 300 ml + 原液 30 ml');
  });

  it('固定水量', () => {
    expect(convert(range(3, 10), 'sprayer', 10000)).toBe('水 10 L + 原液 3.333 L　～　水 10 L + 原液 1 L');
    expect(convert({ kind: 'neat' }, 'none', 1000)).toBe('直接用原液');
    expect(convert(range('neat', 10), 'none', 300)).toBe('直接用原液　～　水 300 ml + 原液 30 ml');
  });

  it('含“原液”的定量配方不等于原液直用，括号里的例子不参与计算', () => {
    const rows = PRODUCTS.flatMap((p) => p.dilutions);
    const byText = (text: string) => rows.find((x) => x.originalText === text)!.ratio;
    const fixed = byText('40 ml 原液 + 水至 500 ml');
    expect(fixed).toEqual({ kind: 'fixedVolume', concentrateMl: 40, totalMl: 500 });
    expect(convert(fixed, 'sprayer', 'auto')).toBe('');
    const dose = byText('4 瓶盖 / 8 L 水（约 1:300）');
    expect(dose).toEqual({ kind: 'dose', amount: 4, unit: 'cap', per: { amount: 8, unit: 'waterL' } });
    expect(convert(dose, 'bucket', 1000)).toBe('');
    expect(convert(byText('原液（喷在布上）'), 'none', 300)).toBe('直接用原液');
    expect(waterParts(byText('1:6（官方：至少稀释到 1:6）'))).toEqual([6]);
  });

  it('非法数字和未结构化的配比在导入时被拒绝', () => {
    for (const r of ['11:50', '1:0', '1:2.5', '1:10 – 20', '1:10 + 40 ml 原液', '原液另加 30 ml', '即用（1:10）',
      ratio(0), ratio(2.5), ratio(-1), ratio(NaN), ratio(Infinity), range(10, 10)]) {
      expect(recipe.safeParse(r).success, JSON.stringify(r)).toBe(false);
    }
  });

  it('保留精确水量，两个范围端点不会因小数位不足归零', () => {
    expect(convert(ratio(1000), 'bucket', 10)).toBe('水 10 ml + 原液 0.01 ml');
    expect(convert(range(200, 400), 'none', 10)).toBe('水 10 ml + 原液 0.05 ml　～　水 10 ml + 原液 0.025 ml');
    expect(convert(ratio(10), 'sprayer', 1049)).toBe('水 1.049 L + 原液 105 ml');
    expect(convert(ratio(1), 'sprayer', 1049)).toBe('水 1.049 L + 原液 1.049 L');
  });

  it('跳过无效水量，避免产生 NaN 或超出输入范围的配方', () => {
    for (const volume of [NaN, Infinity, -1, 0, 9, 100001]) {
      expect(conversionLines(ratio(10), 'sprayer', volume)).toEqual([]);
    }
  });

  it('即用产品不换算', () => {
    expect(convert({ kind: 'ready' }, 'sprayer', 'auto')).toBe('');
  });
});

describe('完整目录的配比边界', () => {
  it('定量配方不生成直用指令，合法配比在最小与最大水量下始终显示正数', () => {
    for (const p of PRODUCTS) {
      for (const { ratio, tool, originalText } of p.dilutions) {
        const where = `${p.id} ${originalText}`;
        const main = originalText.split('（')[0];
        const expected = [...main.matchAll(/^原液|1:(\d+)/g)].map((m) => m[1] ? Number(m[1]) : 'neat');
        expect(waterParts(ratio), where).toEqual(expected);
        for (const w of [10, 1049, 100000]) {
          const lines = conversionLines(ratio, tool, w);
          expect(lines, where).toHaveLength(expected.length);
          lines.forEach((line, i) => {
            if (expected[i] === 'neat') expect(line, where).toBe('直接用原液');
            else {
              const dose = line.match(/\+ 原液 ([\d.]+) (?:ml|L)$/);
              expect(Number(dose?.[1]), where).toBeGreaterThan(0);
            }
          });
        }
      }
    }
  });
});

describe('formatMl', () => {
  it('格式化', () => {
    expect(formatMl(1500)).toBe('1.5 L');
    expect(formatMl(2000)).toBe('2 L');
    expect(formatMl(3.33)).toBe('3.3 ml');
    expect(formatMl(0.0001)).toBe('< 0.001 ml');
    expect(formatMl(66.6)).toBe('67 ml');
  });
});

describe('parseWater', () => {
  it('支持 ml / L / 升，单位缺省为 ml', () => {
    expect(parseWater('750')).toBe(750);
    expect(parseWater('750 ml')).toBe(750);
    expect(parseWater('1.5L')).toBe(1500);
    expect(parseWater('20 升')).toBe(20000);
  });
  it('无效或超出范围返回 null', () => {
    expect(parseWater('')).toBeNull();
    expect(parseWater('abc')).toBeNull();
    expect(parseWater('5')).toBeNull();
    expect(parseWater('500L')).toBeNull();
  });
  it('自定义水量参与换算', () => {
    expect(convert(ratio(10), 'sprayer', 750)).toBe('水 750 ml + 原液 75 ml');
  });
});
