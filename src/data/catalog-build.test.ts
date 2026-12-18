import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { catalogDir, readCatalog } from '../../scripts/catalog';
import { FLOWS, PRODUCTS, SUBCATS, getProduct, stepsOf } from './index';
import { cards, chips, flowItems } from './flow-list';
import { flowChips } from './catalog';
import { NAVIGATION } from './subcategories';
import { flowView } from './flow-view';
import { flowsFile, productRecord, productsFile } from './schema';

describe('目录编译', () => {
  it('应用加载的记录、流程、导航与源文件逐字段一致', () => {
    expect({ products: PRODUCTS, flows: FLOWS, subcategories: SUBCATS }).toEqual(readCatalog());
  });

  it('浏览器导航只有子分类摘要，数量与服务端有序产品清单一致', () => {
    expect(NAVIGATION).toEqual(SUBCATS.map(({ ids, ...s }) => ({ ...s, count: ids.length })));
  });

  it('缓存的流程显示、检索顺序和引用产品与完整目录一致', () => {
    expect(cards).toEqual(FLOWS.map(flowView));
    expect(flowItems.map((f) => f.id)).toEqual(FLOWS.map((f) => f.id));
    expect(chips).toEqual(flowChips(FLOWS).map((p) => ({ ...p, type: getProduct(p.id).type })));
  });

  it('流程只传原文，主步骤、分支及变体均不遗漏', () => {
    for (const f of FLOWS) {
      const view = flowView(f);
      const sent = [...view.steps, ...(view.branch?.steps ?? [])].flatMap((s) => [s, ...s.variants ?? []]);
      const source = stepsOf(f).flatMap((s) => [s, ...s.variants ?? []]);
      expect(sent.map((s) => s.ratio), f.id).toEqual(source.map((s) => s.ratio?.originalText));
      expect(JSON.stringify(view), f.id).not.toContain('"parts":');
    }
  });

  it('拒绝未知字段、材质重复、排除冲突、工具错误和没有出处的托管资料', () => {
    const product = productsFile.parse(readJSON(join(catalogDir, 'koch', 'products.json'))).products.find((p) => p.id === 'K-gsf')!;
    const row = product.dilutions[0];
    for (const changes of [
      { typo: true }, { category: 'wash' }, { order: 0 },
      { materials: { ...product.materials, include: ['plastik'] } },
      { materials: { originalText: '—', include: ['glass'], exclude: [] } },
      { materials: { ...product.materials, include: ['paint', 'paint'] } },
      { materials: { ...product.materials, include: ['paint'], exclude: ['paint'] } },
      { materials: { ...product.materials, exclude: ['metal', 'metal'] } },
      { dilutions: [{ ...row, tool: '未知工具' }] },
      { sds: { ...product.sds, originalUrl: undefined, provenanceNote: undefined } },
      { sds: { ...product.sds, sha256: 'x' } },
      { sds: { ...product.sds, url: 'https://sds.kokoda.fun/wrong.pdf' } },
    ]) {
      expect(productRecord.safeParse({ ...product, ...changes }).success, JSON.stringify(changes)).toBe(false);
    }
  });
});

function readJSON(file: string): unknown {
  return JSON.parse(readFileSync(file, 'utf8'));
}

// 使用隔离副本制造跨文件错误，校验失败不能改写真实目录。
function withCopy(run: (dir: string) => void) {
  const dir = mkdtempSync(join(tmpdir(), 'wash-guide-test-'));
  try {
    cpSync(catalogDir, dir, { recursive: true });
    run(dir);
  } finally {
    rmSync(dir, { force: true, recursive: true });
  }
}

describe('跨文件约束', () => {
  it('新增产品只需维护产品文件，跨品牌的子分类顺序由 order 决定', () => {
    withCopy((dir) => {
      const path = join(dir, 'koch/products.json');
      const data = productsFile.parse(readJSON(path));
      const p = data.products.find((x) => x.id === 'K-gsf')!;
      data.products.push({ ...p, id: 'K-new', order: 15, sds: undefined, code: undefined, image: null });
      writeFileSync(path, JSON.stringify(data));
      const catalog = readCatalog(dir);
      expect(catalog.products.find((x) => x.id === 'K-new')).toMatchObject({ brand: 'K', category: 'pre' });
      expect(catalog.subcategories.find((s) => s.id === p.subcategory)!.ids).toEqual(['L-neve', 'K-new', 'K-gsf']);
    });
  });

  it('拒绝重复 ID、缺失子分类、跨品牌位置冲突和缺少配件形态', () => {
    withCopy((dir) => {
      const path = join(dir, 'koch/products.json');
      const data = productsFile.parse(readJSON(path));
      const p = data.products.find((x) => x.id === 'K-gsf')!;
      const cases = [
        [{ id: p.id }, /产品 ID 重复/],
        [{ id: 'M-test' }, /ID 与品牌/],
        [{ subcategory: 'not-here' }, /未知子分类/],
        [{ order: 10 }, /L-neve/],
        [{ subcategory: 'acc-clay' }, /form/],
        [{ form: 'tool' }, /form/],
        [{ dialutions: [] }, /products\.json[\s\S]*dialutions/],
      ] as const;
      for (const [changes, expected] of cases) {
        const extra = { ...p, id: 'K-new', order: 15, sds: undefined, code: undefined, ...changes };
        writeFileSync(path, JSON.stringify({ ...data, products: [...data.products, extra] }));
        expect(() => readCatalog(dir)).toThrow(expected);
      }
    });
  });

  it('主流程、分支、变体和组合的每一层都检查引用', () => {
    withCopy((dir) => {
      const path = join(dir, 'labocosmetica/flows.json');
      const data = flowsFile.parse(readJSON(path));
      const invalid = (pattern: RegExp) => {
        writeFileSync(path, JSON.stringify(data));
        expect(() => readCatalog(dir)).toThrow(pattern);
      };
      const steps = data.flows.flatMap((f) => f.steps);
      for (const s of [
        steps[0], data.flows.find((f) => f.branch)!.branch!.steps[0],
        steps.find((s) => s.variants)!.variants![0], data.combos[0].steps[0],
      ]) {
        const saved = s.products;
        s.products = ['L-unknown', 'L-primus'];
        invalid(/未收录的产品 L-unknown/);
        s.products = saved;
      }
      data.combos[0].base = 'f-m-ext';
      invalid(/同品牌官方流程/);
      data.combos[0].base = 'f-nonexistent';
      invalid(/同品牌官方流程/);
      data.flows.push(data.flows[0]);
      invalid(/流程 ID 重复/);
    });
  });

  it('品牌文件配错、意外漏掉品牌或 JSON 损坏，错误包含定位信息', () => {
    withCopy((dir) => {
      const path = join(dir, 'labocosmetica/flows.json');
      const data = flowsFile.parse(readJSON(path));
      writeFileSync(path, JSON.stringify({ ...data, brand: 'K' }));
      expect(() => readCatalog(dir)).toThrow(/labocosmetica.*品牌不一致/);
      writeFileSync(path, '{');
      expect(() => readCatalog(dir)).toThrow(/flows\.json/);
      rmSync(join(dir, 'labocosmetica'), { recursive: true });
      expect(() => readCatalog(dir)).toThrow(/缺少品牌目录 L/);
    });
  });
});
