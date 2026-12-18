import { describe, expect, it } from 'vitest';
import { selectCatalog } from './catalog-results';
import { fragmentId, parseFilters } from './filters';
import { codeForLabel } from './catalog';
import { codeTokens, fold } from './search';
import { productItems, productSummaries, flowItems } from '../data/catalog';
import {
  BRAND, CAT_EN, CAT_NAME, PRODUCT_BY_ID, SUBCATS, SUB_OF, TOOL_NAME, imageSrc, materialsOf, cardRatio, cautionTexts, phDisplay, phEvidenceNotes, phText,
} from '../data';

const select = (query: string, favorites: string[] = []) => selectCatalog(productItems, flowItems, parseFilters(query), favorites);
describe('共享目录筛选', () => {
  it('流程搜索、侧栏与场景计数来自相同结果', () => {
    const empty = select('?q=zzzznonexistent');
    expect(empty.flows).toHaveLength(0);
    expect(empty.flowSceneCounts['']).toBe(0);
    expect(empty.flowBrandCounts['']).toBe(0);
    const matching = select('?q=PPF&brand=L');
    expect(matching.flows.length).toBeGreaterThan(0);
    expect(matching.flowSceneCounts['']).toBe(matching.flows.length);
    expect(matching.flows.every((f) => f.brand === 'L')).toBe(true);
  });
  it('材质单选，分类计数保留切换分类所需的候选数', () => {
    const result = select('?material=rubber&brand=K&category=trim');
    expect(result.products.length).toBeGreaterThan(0);
    expect(result.products.every((p) => p.brand === 'K' && p.category === 'trim' && p.materials.includes('rubber'))).toBe(true);
    expect(result.materialCounts.rubber).toBe(result.products.length);
    expect(result.materialCounts['']).toBe(select('?brand=K&category=trim').products.length);
    expect(result.productCounts.trim).toBe(result.products.length);
    expect(result.subCounts['']).toBe(result.products.length);
  });
  it('CarPro 镀膜的玻璃筛选与目录材质计数均排除 CQUARTZ Aqua', () => {
    const base = select('?brand=C&category=coat');
    expect(base.products.some((p) => p.id === 'C-cq-aqua')).toBe(true);
    expect(base.materialCounts.glass ?? 0).toBe(0);
    expect(select('?brand=C&category=coat&material=glass').products).toEqual([]);
    expect(select('?brand=C&category=coat&material=paint').products.some((p) => p.id === 'C-cq-aqua')).toBe(true);
  });
  it('已删除产品的收藏不会虚增数字，收藏筛选仍与其他条件取交集', () => {
    const result = select('?category=fav&brand=C', ['C-reset', 'L-primus', 'deleted-product']);
    // 「我的常用」的数字和其他选项一样跟着品牌走；总数单独给「还没有常用」的提示用
    expect(result.favoriteCount).toBe(1);
    expect(result.favoriteTotal).toBe(2);
    expect(result.products.map((p) => p.id)).toEqual(['C-reset']);
  });
  it('分类目录只在收藏范围内收窄，搜索分组覆盖所有命中且不重复', () => {
    const fav = select('?category=fav', ['K-gsf', 'K-gsf', 'deleted']);
    expect(fav.indexCounts).toEqual({ '': 1, pre: 1 });
    const scoped = select('?category=pre');
    expect(scoped.indexCounts).toEqual(scoped.productCounts);
    expect(scoped.indexCounts.wash).toBeGreaterThan(0);
    for (const q of ['', 'Po', '皮革', '1:10', 'Koch', '没有这种产品']) {
      const { products, productGroups } = select(`?q=${q}`);
      const shown = productGroups.flatMap((group) => group.items.map((p) => p.id));
      expect(shown.sort(), q).toEqual(products.map((p) => p.id).sort());
      expect(new Set(shown).size, q).toBe(shown.length);
    }
  });
  it('解码旧锚点时忽略损坏编码与目录标识之外的内容', () => {
    expect(fragmentId('#G%2Drestartwash')).toBe('G-restartwash');
    expect(fragmentId('#f-k-int')).toBe('f-k-int');
    for (const hash of ['', '#%', '#%E0', '#f-xx%2Fyy', '#L-primus?brand=C']) {
      expect(fragmentId(hash)).toBe('');
    }
  });
  it('非法筛选被忽略，旧的多选材质链接取第一个有效材质', () => {
    expect(parseFilters('?brand=bad&category=bad&scene=bad&material=unknown,rubber,plastic')).toEqual({ brand: '', category: '', scene: '', material: 'rubber', query: '' });
  });
  it('精简投影保留所有原有可搜索文本、配比和 pH 展示，不发送详情字段', () => {
    expect(productSummaries.map((p) => p.id)).toEqual(SUBCATS.flatMap((s) => s.ids));
    expect(productSummaries).toHaveLength(PRODUCT_BY_ID.size);
    for (const summary of productSummaries) {
      const source = PRODUCT_BY_ID.get(summary.id)!;
      expect(summary.image, summary.id).toBe(imageSrc(source));
      expect(summary.materials, summary.id).toEqual(materialsOf(source));
      expect(summary.hazard, summary.id).toBe(source.hazard?.ingredient);
      for (const key of ['text', 'rank', 'steps', 'sds', 'dilutions', 'notes']) {
        expect(summary, summary.id).not.toHaveProperty(key);
      }
    }
    for (const item of productItems) {
      const p = PRODUCT_BY_ID.get(item.id)!;
      const fullText = [
        p.name, ...codeTokens(p.code), p.type, p.materials.originalText, CAT_NAME[p.category], CAT_EN[p.category],
        SUB_OF.get(p.id)!.name, BRAND[p.brand], phText(p) ?? '', ...p.dilutions.flatMap((d) => [d.scene, d.originalText, TOOL_NAME[d.tool]]),
        ...cautionTexts(p.cautions), ...p.notes, ...phEvidenceNotes(p.ph),
      ].join(' ');
      expect(item.text, p.id).toBe(fold(fullText));
      expect(item.code).toBe(p.code);
      expect(item.ratio).toEqual(cardRatio(p));
      expect(item.ph).toEqual(phDisplay(p));
      expect(item).not.toHaveProperty('steps');
      expect(item).not.toHaveProperty('sds');
    }
  });
  it('产品、流程和首项排序使用相同的缩写规则', () => {
    for (const [q, id] of [['Cg₀₁', 'K-ceramic-glass-cg001'], ['H9₀₂', 'K-heavy-cut-h902'], ['Ｓ０．０２', 'K-spray-sealant']]) {
      const result = select(`?q=${encodeURIComponent(q)}`);
      expect(result.productGroups[0].items[0].id).toBe(id);
      expect(result.flows.map((f) => f.id)).toContain('f-k-ceramic');
    }
    for (const q of ['Hlp1 / Hlp2', 'Hlp1/Hlp2', 'Hlp1', 'Hlp2']) {
      expect(select(`?q=${encodeURIComponent(q)}`).productGroups[0].items[0].id).toBe('K-headlight-polish-set');
    }
    expect(select('?q=Gs').productGroups[0].items[0].id).toBe('K-green-star');
    expect(select('?q=Gsf').productGroups[0].items[0].id).toBe('K-gsf');
    expect(select('?q=Gsf&brand=C').productGroups).toEqual([]);
    expect(select('?q=constructor').productGroups).toEqual([]);
    expect(select('?q=__proto__').flows).toEqual([]);
  });
  it('缩写只在名称中已独立出现时省略，普通单词的开头仍需标注', () => {
    for (const code of ['Fe', 'Eu', 'Sil', 'Gla', 'Po', 'Qs+', 'Hlp1 / Hlp2']) {
      expect(codeForLabel(productItems.find((p) => p.code === code)!)).toBe(code);
    }
    expect(codeForLabel({ name: 'Heavy Cut H9.02', code: 'H9.02' })).toBeUndefined();
    expect(codeForLabel({ name: 'Example Gs9', code: 'Gs' })).toBe('Gs');
  });
  it('所有考赫官方瓶身缩写都能搜到对应产品并排在最高相关度，流程也能按缩写搜到', () => {
    const coded = productItems.filter((p) => p.code);
    expect(coded.length).toBeGreaterThanOrEqual(89);
    for (const item of coded) {
      for (const token of codeTokens(item.code)) {
        const res = select(`?q=${encodeURIComponent(token)}`);
        expect(res.productGroups[0]?.items[0]?.id, `${item.id} (${token}) 应排第一`).toBe(item.id);
      }
    }
    // 流程页支持按用到的考赫产品缩写搜索
    expect(select('?q=S0.02').flows.some((f) => f.id === 'f-k-ceramic')).toBe(true);
    expect(select('?q=s002').flows.some((f) => f.id === 'f-k-ceramic')).toBe(true);
    expect(select('?q=S0.03').flows.some((f) => f.id === 'f-k-coat-maint')).toBe(true);
    expect(select('?q=S0.03').flows.some((f) => f.id === 'c-k-wetseal')).toBe(true);
    expect(select('?q=Sil').flows.some((f) => f.id === 'f-k-ceramic')).toBe(true);
    expect(select('?q=Tea').flows.some((f) => f.id === 'f-k-ceramic')).toBe(true);
    expect(select('?q=Po').flows.some((f) => f.id === 'f-k-int')).toBe(true);
    expect(select('?q=St0.01').flows.some((f) => f.id === 'f-k-int')).toBe(true);
    expect(select('?q=Gsf').flows.some((f) => f.id === 'f-k-wash')).toBe(true);
  });
});
