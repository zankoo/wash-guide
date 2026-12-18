import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';
import { BreadcrumbData } from '@/components/breadcrumbs';
import { BRAND, BRANDS, FLOWS, PRODUCTS, getProduct, imageSrc } from '@/data';
import { brandFromSlug, brandPath, BRAND_SLUG } from './brand-path';
import { flowHref, flowPath } from './flow-path';
import { productMetadata } from './seo';
import { SITE_URL } from './site';

const meta = (id: string) => productMetadata(getProduct(id));

describe('搜索结果中的产品说明', () => {
  it('给出工具和场景，保留原文中的浓度与单位', () => {
    expect(meta('K-gsf').title).toContain('Gentle Snow Foam (Gsf) 稀释比例');
    expect(meta('K-gsf').description).toContain('雪泡预洗（泡沫喷壶） 1:50（20 ml / 1 L）');
    expect(meta('L-primus').description).toContain('PA壶 夏季污垢 1:10');
    expect(meta('C-reset').description).toContain('手洗 1:500');
    expect(meta('G-restartwash').description).toContain('40 ml 原液 + 水至 500 ml');
    const product = getProduct('K-green-star');
    const limit = product.dilutions.find((d) => d.role === 'limit')!;
    const onlyLimit = productMetadata({ ...product, dilutions: [limit] });
    expect(onlyLimit.title).not.toContain('稀释比例');
    expect(onlyLimit.description).not.toContain(limit.originalText);
  });

  it('区分即用、配件与资料缺失，保留材质排除条件', () => {
    expect(meta('B-pf1').description).toContain('干车上蜡，即用');
    expect(meta('B-pf1').openGraph?.images).toBeUndefined();
    expect(meta('C-cq-aqua').description).toContain('玻璃除外');
    for (const id of ['B-pf1', 'F-booster', 'C-cq-aqua', 'L-audace']) {
      expect(meta(id).title, id).not.toContain('稀释比例');
    }
  });

  it('按滴、喷、瓶盖或重量计量时保留单位与场景，补充说明后面的产品类型不会丢失', () => {
    expect(meta('L-audace').description).toContain('海绵盘（旋转机 / DA） 3 滴');
    expect(meta('L-perfecta-sio2').description).toContain('2–3 喷（小区域不超过 2 喷）');
    expect(meta('M-black-wrap-shampoo').description).toContain('4 瓶盖 / 8 L 水（约 1:300）');
    expect(meta('F-mfwash').description).toContain('每 kg 布约 15 ml');
    expect(meta('F-plast-satin').title).toContain('中控养护喷雾');
  });

  it('有风险标记的产品优先显示原有成分警示，摘要不单独给出配比', () => {
    for (const p of PRODUCTS) {
      if (!p.hazard) continue;
      const description = productMetadata(p).description;
      expect(description).toContain(p.hazard.ingredient);
      expect(description).toContain('安全提示');
      expect(description).not.toMatch(/1:\d/);
    }
  });

  it('每款都有唯一标题、摘要和干净的正式网址，没有占位符', () => {
    const titles = new Set();
    const descriptions = new Set();
    for (const p of PRODUCTS) {
      const m = productMetadata(p);
      const url = `${SITE_URL}/p/${p.id}`;
      expect(m.title, p.id).toContain(p.name);
      expect(m.description, p.id).toContain(BRAND[p.brand]);
      expect(m.description, p.id).not.toMatch(/(?:规格为|适用材质为)\s*—|undefined|\[object Object\]/);
      expect(m.alternates?.canonical, p.id).toBe(url);
      expect(m.openGraph?.url, p.id).toBe(url);
      titles.add(m.title);
      descriptions.add(m.description);
    }
    expect(titles.size).toBe(PRODUCTS.length);
    expect(descriptions.size).toBe(PRODUCTS.length);
  });
});

describe('站点结构', () => {
  it('品牌可逆，组合指向基础流程中的锚点，只有完整页面进入站点地图', () => {
    for (const b of BRANDS) expect(brandFromSlug(BRAND_SLUG[b])).toBe(b);
    expect(brandFromSlug('constructor')).toBeUndefined();
    const paths = ['/', '/flows', ...BRANDS.map(brandPath), ...PRODUCTS.map((p) => `/p/${p.id}`)];
    for (const f of FLOWS) {
      if (f.kind === 'off') paths.push(flowPath(f));
      else expect(flowHref(f)).toBe(`/flows/${f.base}#${f.id}`);
    }
    const entries = sitemap();
    expect(new Set(entries.map((row) => row.url)).size).toBe(paths.length);
    expect(entries.map((row) => row.url).sort()).toEqual(paths.map((path) => SITE_URL + path).sort());
    expect(entries.flatMap((row) => row.images ?? []).sort()).toEqual(
      PRODUCTS.map(imageSrc).filter(Boolean).map((src) => SITE_URL + src).sort(),
    );
    expect(robots().sitemap).toBe(`${SITE_URL}/sitemap.xml`);
  });

  it('带 HTML 的产品名只能作为 JSON 字符串，不能关闭当前脚本', () => {
    const name = '</script><script>alert(1)</script>';
    const html = renderToStaticMarkup(createElement(BreadcrumbData, { items: [{ name, path: '/p/example' }] }));
    expect(html.match(/<script/g)).toHaveLength(1);
    const data = JSON.parse(html.slice(html.indexOf('>') + 1, html.lastIndexOf('</script>')));
    expect(data.itemListElement[1]).toMatchObject({ name, position: 2 });
  });
});
