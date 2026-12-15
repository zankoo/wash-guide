import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FLOWS, FLOW_BY_ID, PRODUCTS, PRODUCT_BY_ID, SDS_SOURCES, SUBCATS, cardRatio, materialsOf, productsOfStep, stepsOf } from './index';
import { codeTokens } from '../lib/search';
import { SDS_R2_ORIGIN } from './sds-sources';
import { CAT_NAME, SCENE_NAME } from './taxonomy';
import { PRODUCT_IDS } from './product-ids';

describe('数据完整性', () => {
  it('产品和流程 id 不重复', () => {
    expect(PRODUCT_BY_ID.size).toBe(PRODUCTS.length);
    expect(FLOW_BY_ID.size).toBe(FLOWS.length);
  });

  it('自动生成的 proxy 产品 id 列表与产品数据一致', () => {
    expect([...PRODUCT_IDS]).toEqual(PRODUCTS.map((p) => p.id));
  });

  it('分类和场景都在列表里', () => {
    for (const p of PRODUCTS) expect(CAT_NAME[p.category], p.id).toBeDefined();
    for (const f of FLOWS) expect(SCENE_NAME[f.scene], f.id).toBeDefined();
  });

  it('流程引用的产品和组合引用的官方流程都存在', () => {
    for (const f of FLOWS) {
      for (const x of stepsOf(f)) for (const id of productsOfStep(x)) expect(PRODUCT_BY_ID.has(id), `${f.id} → ${id}`).toBe(true);
      if (f.kind === 'combo') expect(FLOW_BY_ID.get(f.base)?.kind, `${f.id} → ${f.base}`).toBe('off');
    }
  });

  it('除显式无图外每款产品都有本地图，且没有多余图片', () => {
    const files = new Set(readdirSync(new URL('../../public/img', import.meta.url)));
    const local = PRODUCTS.filter((p) => p.image !== null).map((p) => `${p.id}.webp`);
    for (const f of local) expect(files.has(f), f).toBe(true);
    expect(files.size).toBe(local.length);
  });

  it('每款产品恰好属于一个子分类，且子分类与产品分类一致', () => {
    const ids = SUBCATS.flatMap((s) => s.ids);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(SUBCATS.map((s) => s.id)).size).toBe(SUBCATS.length);
    for (const s of SUBCATS) for (const id of s.ids) expect(PRODUCT_BY_ID.get(id)?.category, `${s.id} → ${id}`).toBe(s.category);
    for (const p of PRODUCTS) expect(ids, p.id).toContain(p.id);
  });

  it('官方瓶身缩写格式规范，同品牌内展开后的缩写不冲突', () => {
    const seen = new Map<string, string>();
    for (const p of PRODUCTS) {
      if (!p.code) continue;
      expect(p.code, p.id).toMatch(/^[A-Z][A-Za-z0-9.+]*(?: \/ [A-Z][A-Za-z0-9.+]*)*$/);
      for (const token of codeTokens(p.code)) {
        const key = `${p.brand}:${token}`;
        expect(seen.get(key), `${p.id} 的缩写 ${token} 与 ${seen.get(key)} 冲突`).toBeUndefined();
        seen.set(key, p.id);
      }
    }
  });
});

describe('卡片比例标签', () => {
  const card = (id: string) => cardRatio(PRODUCT_BY_ID.get(id)!);

  it('场景和配比各自保留，提示文字不参与分拆', () => {
    for (const id of ['L-primus', 'M-foam-gun-prewash']) {
      expect(card(id)).toEqual({ context: 'PA壶 · 夏季污垢', value: '1:10' });
    }
    expect(card('C-reset')).toEqual({ context: '桶洗', value: '1:500' });
    expect(card('L-idrosave')).toEqual({ context: '桶洗', value: '1:250' });
    expect(card('P-true-vue')).toEqual({ context: '喷雾壶 · 即用版', value: '即用' });
    expect(card('M-exterior-quick-detailer').tone).toBe('ready');
    expect(card('L-audace').tone).toBe('ready');
    expect(card('P-perfect-putty-purple').tone).toBe('ready');
    expect(card('P-reset-clay').context).toBe('配件');
  });

  it('每款产品仅提供一组非空字段，不残留注释、分隔符与重复词', () => {
    for (const p of PRODUCTS) {
      const { context, value } = cardRatio(p);
      expect(context.trim(), p.id).toBeTruthy();
      expect(value.trim(), p.id).toBeTruthy();
      expect(context, p.id).not.toMatch(/[·/]\s*$|桶洗 · (水桶|洗车桶|手洗)|视脏污|按污垢和表面|视用途/);
      expect(context + value, p.id).not.toMatch(/[（()）]/);
    }
  });

  it('VDA 浓度上限不会重复成第二个施工配比', () => {
    expect(card('K-super-foam')).toEqual({ context: 'PA壶', value: '1:50 – 1:100' });
  });

  it('同一个意思只用一种写法', () => {
    for (const p of PRODUCTS) {
      for (const { originalText: r } of p.dilutions) {
        expect(r, p.id).not.toMatch(/即用原液|水加 .*瓶盖|^最高 1:/);
        // 不需要稀释的产品写「即用」，「原液」只用在需要稀释的产品上
        if (/^原液/.test(r)) expect(p.dilutions.some(({ ratio }) => ['range', 'ratio', 'choices'].includes(ratio.kind)), p.id).toBe(true);
      }
    }
  });
});

describe('适用材质', () => {
  const tags = (id: string) => materialsOf(PRODUCT_BY_ID.get(id)!);

  it('资料未列明的材质不推断成适用或禁用', () => {
    expect(tags('L-venere')).not.toContain('ppf');
    expect(tags('L-perfecta')).toEqual(['paint', 'ppf', 'plastic', 'metal']);
    expect(PRODUCT_BY_ID.get('C-multix')!.materials).toEqual({ originalText: '多种表面', include: [], exclude: [] });
  });

  it('明确排除的玻璃不能生成正向筛选项', () => {
    expect(PRODUCT_BY_ID.get('C-cq-aqua')!.materials.exclude).toEqual(['glass']);
    expect(tags('C-cq-aqua')).toEqual(['paint']);
  });

  it('过滤只依赖标签，独立于标点、措辞和括号中的提醒', () => {
    for (const originalText of ['车漆（不可用于玻璃）', '除玻璃外', 'Paint only', '玻璃']) {
      expect(materialsOf({ materials: { originalText, include: ['paint'], exclude: ['glass'] } })).toEqual(['paint']);
    }
  });

  it('喷漆合金轮毂不推导出车漆或金属', () => {
    expect(tags('M-wheel-tyre-cleaner')).toEqual(['rubber', 'wheel']);
    expect(tags('K-magic-wheel-cleaner')).toEqual(['wheel']);
  });

  it('区分哑光漆和哑光塑料饰条', () => {
    expect(tags('L-neve')).toContain('matte');
    expect(tags('C-cq-skin')).toEqual(['ppf', 'wrap', 'plastic']);
  });
});

describe('pH', () => {
  const num = (v: string) => {
    const xs = (v.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
    return xs.reduce((a, b) => a + b, 0) / xs.length;
  };

  it('数值写法统一（如 12.5、6–8、> 12、≥ 11）', () => {
    for (const p of PRODUCTS) {
      if (!p.ph) continue;
      const { category: k, value: v } = p.ph;
      if (k === 'na') expect(v, p.id).toBeUndefined();
      if (v) expect(v, p.id).toMatch(/^(?:[<>≥≤] )?-?\d+(?:\.\d+)?(?:–\d+(?:\.\d+)?)?$/);
    }
  });

  it('酸碱性和数值一致：< 6 酸性，6–8 中性，> 8 碱性', () => {
    for (const p of PRODUCTS) {
      const { category: k, value: v } = p.ph ?? {};
      if (!k || k === 'na' || !v) continue;
      const n = num(v);
      expect(k, `${p.id} pH ${v}`).toBe(n < 6 ? 'acid' : n <= 8 ? 'neu' : 'alk');
    }
  });
});

describe('SDS 和危险品标注', () => {
  it('SDS 只关联已收录的产品，统一托管在 R2 或保留受限远程地址', () => {
    expect(existsSync(new URL('../../public/sds', import.meta.url))).toBe(false);
    for (const p of PRODUCTS) {
      if (!p.sds) continue;
      const { url, source, hosting } = p.sds;
      expect(SDS_SOURCES[source], p.id).toBeDefined();
      expect(p.sds.language, p.id).toBeTruthy();
      if (hosting === 'r2') {
        expect(url, p.id).toBe(`${SDS_R2_ORIGIN}/${p.id}.pdf`);
        expect(p.sds.originalUrl || p.sds.provenanceNote, p.id).toBeTruthy();
        expect(p.sds.sha256, p.id).toMatch(/^[a-f0-9]{64}$/);
      } else {
        expect(url, p.id).toMatch(/^https:\/\//);
        expect(url, p.id).not.toMatch(new RegExp(`^${SDS_R2_ORIGIN.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/`));
      }
    }
  });

  it('标了危险品的产品都有可以核对的 SDS', () => {
    for (const p of PRODUCTS.filter((p) => p.hazard)) expect(p.sds, p.id).toBeDefined();
    expect(PRODUCTS.filter((p) => p.hazard).map((p) => p.id).sort()).toEqual(['K-triple-acid-star', 'L-energo']);
  });
});
