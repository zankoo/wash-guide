import { expect, test } from '@playwright/test';
import { BRANDS, FLOWS, PRODUCTS, imageSrc } from '../src/data';
import { brandPath } from '../src/lib/brand-path';
import { flowPath } from '../src/lib/flow-path';
import { SITE_NAME, SITE_URL } from '../src/lib/site';

const bot = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';

test.describe('原始 HTML 与站点地图', () => {
  test.use({ userAgent: bot, serviceWorkers: 'block' });

  test('由首页沿真实链接能访问全部规范页，图片、面包屑与站点地图一致', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto('/robots.txt');
    await expect(page.locator('body')).toContainText(`Sitemap: ${SITE_URL}/sitemap.xml`);

    // 在预览站点内抓取，绝不按 sitemap 中写明的生产域名发请求。DOMParser 不执行页面脚本。
    const result = await page.evaluate(async ({ site, name }) => {
      const xml = await (await fetch('/sitemap.xml')).text();
      const parser = new DOMParser();
      const sitemap = parser.parseFromString(xml, 'application/xml');
      const errors: string[] = [];
      const routes = new Map<string, string | null>();
      for (const entry of sitemap.querySelectorAll('url')) {
        const url = new URL(entry.querySelector('loc')!.textContent!);
        const image = entry.getElementsByTagNameNS('http://www.google.com/schemas/sitemap-image/1.1', 'loc')[0];
        if (url.origin !== site || url.search || url.hash || routes.has(url.pathname)) errors.push(url.href);
        routes.set(url.pathname, image?.textContent ?? null);
      }
      const titles = new Set<string>();
      const descriptions = new Set<string>();
      const edges = new Map<string, string[]>();
      async function check(path: string) {
        const response = await fetch(path, { redirect: 'manual' });
        const dom = parser.parseFromString(await response.text(), 'text/html');
        const problems = (reason: string) => errors.push(`${path} ${reason}`);
        const one = (selector: string) => {
          const nodes = dom.querySelectorAll(selector);
          if (nodes.length !== 1) problems(`${selector} × ${nodes.length}`);
          return nodes[0];
        };
        if (response.status !== 200) problems(`HTTP ${response.status}`);
        const robots = [
          response.headers.get('x-robots-tag'), ...Array.from(dom.querySelectorAll('meta[name=robots]'), (tag) => tag.getAttribute('content')),
        ].join(' ');
        if (/noindex|nofollow|\bnone\b/i.test(robots)) problems(robots);
        if (!one('h1')?.textContent?.trim()) problems('缺少主标题');
        const title = one('head title')?.textContent?.trim();
        const description = one('head meta[name=description]')?.getAttribute('content')?.trim();
        if (!title || titles.has(title)) problems('标题缺失或重复');
        if (!description || descriptions.has(description)) problems('摘要缺失或重复');
        if (title) titles.add(title);
        if (description) descriptions.add(description);
        const canonical = one('head link[rel=canonical]')?.getAttribute('href');
        const og = one('head meta[property="og:url"]')?.getAttribute('content');
        for (const url of [canonical, og]) {
          if (!url || new URL(url).href !== site + path) problems(`网址不符 ${url}`);
        }
        const image = dom.querySelector('meta[property="og:image"]')?.getAttribute('content') ?? null;
        if (image !== routes.get(path)) problems('站点地图与页面图片不一致');
        if (path.startsWith('/p/') && image) {
          const photo = one('.sh-stage img');
          if (!photo?.getAttribute('alt') || photo.getAttribute('src') !== new URL(image).pathname) problems('产品图或替代文字错误');
          if (dom.querySelector('.sh-stage .ph-img')) problems('有图时不应标注缺图');
        }
        const data = JSON.parse(one('script[type="application/ld+json"]')?.textContent ?? '{}');
        if (path === '/') {
          if (data['@type'] !== 'WebSite' || data.url !== site + '/' || data.name !== name) problems('站点名称');
        } else {
          const trail = data.itemListElement ?? [];
          if (data['@type'] !== 'BreadcrumbList' || trail[0]?.item !== site + '/' || trail.at(-1)?.item !== site + path) {
            problems('面包屑起点或终点');
          }
          for (const [index, item] of trail.entries()) {
            if (item.position !== index + 1 || !item.name || !routes.has(new URL(item.item).pathname)) problems('面包屑层级');
          }
        }
        edges.set(path, Array.from(dom.links, (a) => a.getAttribute('href') ?? '')
          .filter((href) => href.startsWith('/') && !href.includes('?')).map((href) => href.split('#')[0]));
      }
      const paths = [...routes.keys()];
      for (let i = 0; i < paths.length; i += 6) await Promise.all(paths.slice(i, i + 6).map(check));
      const visited = new Set(['/']);
      for (const path of visited) for (const target of edges.get(path) ?? []) {
        if (routes.has(target)) visited.add(target);
      }
      return { paths, images: [...routes.values()].filter(Boolean), errors, unreachable: paths.filter((p) => !visited.has(p)) };
    }, { site: SITE_URL, name: SITE_NAME });

    expect(result.errors).toEqual([]);
    expect(result.unreachable).toEqual([]);
    expect(result.paths.sort()).toEqual([
      '/', '/flows', ...BRANDS.map(brandPath),
      ...FLOWS.filter((f) => f.kind === 'off').map(flowPath),
      ...PRODUCTS.map((p) => `/p/${p.id}`),
    ].sort());
    expect(result.images.sort()).toEqual(PRODUCTS.map(imageSrc).filter(Boolean).map((src) => SITE_URL + src).sort());
  });

  test('筛选条件指向干净地址，未知产品、流程和品牌返回真正的 404', async ({ page }) => {
    for (const path of ['/', '/flows', '/p/K-gsf', '/brands/koch-chemie', '/flows/f-k-wash']) {
      const r = await page.goto(path + '?brand=K&q=gsf&utm_source=test');
      expect(r?.status(), path).toBe(200);
      const url = await page.locator('head link[rel=canonical]').getAttribute('href');
      expect(new URL(url!).href).toBe(SITE_URL + path);
    }
    for (const path of ['/brands/constructor', '/p/not-found', '/flows/c-coat', '/flows/not-found']) {
      const r = await page.goto(path);
      expect(r?.status(), path).toBe(404);
      // Next.js 在 404 水合后可能重复插入相同的指令。原始响应必须有且只有一条，水合后也不得出现冲突。
      const raw = await page.evaluate((html) => {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        return Array.from(doc.querySelectorAll('meta[name=robots]'), (tag) => tag.getAttribute('content'));
      }, await r!.text());
      expect(raw, path).toEqual(['noindex']);
      const hydrated = await page.locator('meta[name=robots]').evaluateAll((tags) => tags.map((tag) => tag.getAttribute('content')));
      expect([...new Set(hydrated)], path).toEqual(['noindex']);
      await expect(page.locator('link[rel=canonical]')).toHaveCount(0);
    }
  });
});

test.describe('无脚本导航', () => {
  test.use({ javaScriptEnabled: false, serviceWorkers: 'block', viewport: { width: 360, height: 780 } });

  test('从首页到品牌、产品、具体流程，再回到产品', async ({ page }) => {
    await page.goto('/');
    await page.locator('.guide-heading summary').click();
    await page.getByRole('navigation', { name: '品牌目录' }).getByText('Koch-Chemie').click();
    await expect(page).toHaveURL(/\/brands\/koch-chemie$/);
    await expect(page.locator('a[href^="/p/"]')).toHaveCount(PRODUCTS.filter((p) => p.brand === 'K').length);
    await page.locator('a[href="/p/K-gsf"]').click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gentle Snow Foam');
    await page.locator('.rel a[href="/flows/f-k-wash"]').click();
    await expect(page).toHaveURL(/\/flows\/f-k-wash$/);
    await page.locator('#f-k-wash a[href="/p/K-gsf"]').first().click();
    await expect(page).toHaveURL(/\/p\/K-gsf$/);
    await page.getByRole('navigation', { name: '面包屑' }).getByText('Koch-Chemie').click();
    await expect(page).toHaveURL(/\/brands\/koch-chemie$/);
  });

  test('流程独立页展示全部备选做法和相关组合', async ({ page }) => {
    await page.goto('/flows');
    await page.locator('#f-3ph-wash h3 a').click();
    await expect(page).toHaveURL(/\/flows\/f-3ph-wash$/);
    const f = FLOWS.find((entry) => entry.id === 'f-3ph-wash')!;
    for (const v of f.steps.flatMap((step) => step.variants ?? [])) {
      await expect(page.locator('#f-3ph-wash .vbox .fs-top').getByText(v.name, { exact: true }).first()).toBeVisible();
    }
    await expect(page.locator('#c-coat')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  });
});

test('从流程页进产品弹窗后返回，独立页面的标题与链接保持一致', async ({ page }) => {
  await page.goto('/flows/f-3ph-wash');
  await page.locator('#f-3ph-wash .pc[href="/p/L-primus"]').first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('head link[rel=canonical]')).toHaveAttribute('href', `${SITE_URL}/flows/f-3ph-wash`);
  await expect(page).toHaveTitle(/Labocosmetica.*3pH/);
  expect(await page.pageErrors({ filter: 'all' })).toEqual([]);
});

test('缺图和图片加载失败时仍提供名称卡片', async ({ page }) => {
  await page.goto('/p/B-pf1');
  await expect(page.locator('.sh-stage .ph-img')).toContainText('PF1');
  await page.route('**/img/K-gsf.webp', (route) => route.abort());
  await page.goto('/p/K-gsf');
  await expect(page.locator('.sh-stage .ph-img')).toContainText('Gentle Snow Foam');
});
