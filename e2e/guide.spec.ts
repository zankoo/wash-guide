import { expect, test, type Page } from '@playwright/test';

test.afterEach(async ({ page }) => expect(await page.pageErrors({ filter: 'all' })).toEqual([]));

async function workerReady(page: Page) {
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
}
async function cacheFavorite(page: Page, id: string) {
  return page.evaluate(async (id) => {
    const registration = await navigator.serviceWorker.ready;
    return new Promise<string[]>((resolve) => {
      const channel = new MessageChannel();
      channel.port1.onmessage = (event) => { channel.port1.close(); resolve(event.data.cached); };
      registration.active!.postMessage({ type: 'cache-pages', urls: [`/p/${id}`] }, [channel.port2]);
    });
  }, id);
}

test('筛选分享、刷新恢复、材质交集与实时换算', async ({ page }) => {
  await page.goto('/?brand=K&category=trim&material=rubber');
  await expect(page.locator('.active-filters')).toContainText('Koch');
  await expect(page.locator('main .card').first()).toBeVisible();
  const count = await page.locator('main .card').count();
  await page.reload();
  await expect(page.locator('main .card')).toHaveCount(count);
  await expect(page.locator('.active-filters')).toContainText('橡胶轮胎');
  await page.goto('/p/L-primus');
  await page.getByRole('button', { name: '自定义', exact: true }).click();
  await page.getByRole('textbox', { name: '我的水量' }).fill('750');
  await expect(page.locator('.cc').first()).toContainText('75 ml');
  await page.reload();
  await expect(page.locator('.cc').first()).toContainText('750 ml');
});

test('慢网络下先显示配比，换算按钮在交互脚本就绪后才可点击', async ({ page }) => {
  let release!: () => void;
  const scriptsReady = new Promise<void>((resolve) => { release = resolve; });
  await page.route('**/_next/static/**/*.js', async (route) => {
    await scriptsReady;
    await route.continue();
  });
  try {
    await page.goto('/p/L-primus', { waitUntil: 'commit' });
    await expect(page.getByRole('heading', { name: 'PRÌMUS 2.0', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: '自定义', exact: true })).toBeDisabled();
  } finally {
    release();
  }
  await page.getByRole('button', { name: '自定义', exact: true }).click();
  await page.getByRole('textbox', { name: '我的水量' }).fill('750');
  await expect(page.locator('.cc').first()).toContainText('75 ml');
});

test('慢网络下筛选恢复后才能编辑搜索，清空不会丢失', async ({ page }) => {
  let release!: () => void;
  const scriptsReady = new Promise<void>((resolve) => { release = resolve; });
  await page.route('**/_next/static/**/*.js', async (route) => {
    await scriptsReady;
    await route.continue();
  });
  await page.setViewportSize({ width: 390, height: 844 });
  try {
    await page.goto('/?brand=F&q=皮革', { waitUntil: 'commit' });
    await expect(page.locator('input[type="search"]')).toBeDisabled();
    await expect(page.locator('.bar')).toHaveAttribute('inert', '');
  } finally {
    release();
  }
  const search = page.getByRole('searchbox');
  await expect(search).toHaveValue('皮革');
  await search.fill('');
  await expect.poll(() => new URL(page.url()).searchParams.has('q')).toBe(false);
  await expect(search).toHaveValue('');
});

test('分类标题吸顶时紧贴筛选栏，中间不露出滚动内容', async ({ page }) => {
  for (const width of [1440, 1000, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    // 等筛选栏把实测高度写入 --bar-h（注水完成）后再量，避免只测到 CSS 默认值
    await page.waitForFunction(() => document.documentElement.style.getPropertyValue('--bar-h') !== '');
    await page.evaluate(() => {
      const sec = document.querySelector('.sec')!;
      window.scrollTo(0, sec.getBoundingClientRect().top + window.scrollY + 40);
    });
    const gap = await page.evaluate(
      () => document.querySelector('.sec-h')!.getBoundingClientRect().top - document.querySelector('.bar')!.getBoundingClientRect().bottom,
    );
    expect(gap, `${width}px`).toBeLessThanOrEqual(0);
    expect(gap, `${width}px`).toBeGreaterThan(-2);
  }
});

test('桌面左栏按 品牌 → 分类 排列，适用材质收在顶栏下拉', async ({ page }) => {
  for (const width of [1440, 1100]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const side = page.getByRole('complementary', { name: '索引' });
    const top = async (name: RegExp) => (await side.getByRole('heading', { name }).boundingBox())!.y;
    const [brand, category] = [await top(/^品牌$/), await top(/^分类/)];
    expect(brand, `${width}px`).toBeLessThan(category);
    await expect(side.getByRole('heading', { name: /^适用材质/ })).toHaveCount(0);
    await expect(page.locator('.bar .mat-pick select')).toBeVisible();
  }
});

test('适用材质单选：选另一个材质会替换当前选择', async ({ page }) => {
  await page.goto('/');
  const mat = page.locator('.bar .mat-pick select');
  await mat.selectOption('plastic');
  await mat.selectOption('paint');
  await expect(page).toHaveURL(/[?&]material=paint(&|$)/);
  await expect(mat).toHaveValue('paint');
  await expect(page.locator('.bar .mat-pick')).toHaveClass(/\bon\b/);
  await expect(page.locator('.active-filters')).toContainText('材质：车漆');
  await expect(page.locator('.active-filters')).not.toContainText('塑料');
  await mat.selectOption('');
  await expect(page).not.toHaveURL(/material=/);
});

test('筛选材质或品牌后左栏仍是可跳转的分类目录', async ({ page }) => {
  await page.goto('/?material=rubber');
  const side = page.getByRole('complementary', { name: '索引' });
  const index = side.getByRole('navigation', { name: '分类目录' });
  await expect(index.getByRole('heading')).toHaveText('分类');
  await expect(index.getByRole('button')).toHaveCount(0);
  const link = index.getByRole('link').last();
  const target = (await link.getAttribute('href'))!;
  await link.click();
  // 最后一个分类可能滚不到顶，滚到页面底部也算到位
  await expect.poll(() => page.locator(target).evaluate((el) => Math.abs(el.getBoundingClientRect().top) < 200 || innerHeight + scrollY >= document.documentElement.scrollHeight - 2)).toBe(true);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
  await expect(page).toHaveURL(/material=rubber/);
  // 只看一个分类时（窄屏分类筛选的链接），点别的分类回到全部分类并跳过去
  await page.goto('/?brand=K&category=wheel');
  await expect(index.getByRole('heading')).toHaveText('分类');
  await index.getByRole('link', { name: /^预洗/ }).click();
  await expect(page).not.toHaveURL(/category=/);
  await expect(page).toHaveURL(/brand=K/);
  await expect.poll(() => page.locator('#cat-pre').evaluate((el) => Math.abs(el.getBoundingClientRect().top) < 200)).toBe(true);
});

test('左栏「我的常用」：分类目录只统计常用、点击跳转不退出常用', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { localStorage.setItem('wash-favorites', JSON.stringify(['C-reset', 'C-ironx'])); dispatchEvent(new StorageEvent('storage', { key: 'wash-favorites' })); });
  const side = page.getByRole('complementary', { name: '索引' });
  await side.getByRole('button', { name: /^我的常用 2$/ }).click();
  await expect(page.locator('main .card')).toHaveCount(2);
  const index = side.getByRole('navigation', { name: '分类目录' });
  await expect(index.getByRole('heading')).toHaveText('分类（我的常用）');
  await expect(index.getByRole('button')).toHaveCount(0);
  const links = index.getByRole('link');
  await expect(links).toHaveCount(2);
  await links.last().click();
  await expect(page.locator('main .card')).toHaveCount(2);
  await expect(side.getByRole('button', { name: /^我的常用/ })).toHaveAttribute('aria-pressed', 'true');
});

test('产品详情弹窗关闭、浏览器前进后退及直接链接', async ({ page }) => {
  await page.goto('/?q=Reset');
  const card = page.locator('main .card[href^="/p/C-reset?"]');
  await expect(card).toBeVisible();
  await card.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: '关闭', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page).toHaveURL(/\?q=Reset$/);
  await page.goForward();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goto('/p/C-clearcut');
  // pH 依据用统一说法，资料原文放在页面最下面的备注里
  await expect(page.locator('.ph-source')).toContainText('SDS 第 9 节 · 原液数据 · 官方资料之间不一致，见备注');
  await expect(page.locator('.ph-source a')).toHaveAttribute('href', 'https://sds.kokoda.fun/C-clearcut.pdf');
  await expect(page.locator('.src.sds')).toHaveAttribute('href', 'https://sds.kokoda.fun/C-clearcut.pdf');
  await expect(page.locator('.remarks')).toContainText('本站按 SDS 第 9 节标注');
  expect(await page.locator('.sh-body > *').evaluateAll((els) => els.at(-2)?.classList.contains('remarks'))).toBe(true);
  // 资料表只给 1% 稀释液 pH 时，标签和依据都写明口径
  await page.goto('/p/F-cristalbel');
  await expect(page.locator('.sh-ph')).toContainText('pH 6.0–8.0 · 1% 稀释液');
  await expect(page.locator('.ph-source')).toContainText('厂商技术资料表 · 1% 稀释液数据');
  await expect(page.locator('.ph-source a')).toHaveAttribute('href', /H0546_1\.pdf$/);
  // 注意事项只放固定措辞；同一种情况在不同品牌页面上写法相同
  for (const id of ['K-green-star', 'P-bug-off']) {
    await page.goto(`/p/${id}`);
    await expect(page.locator('.sh-body .notes')).toContainText('不要在发热的表面上施工。');
    await expect(page.locator('.sh-body .notes:empty, .remarks ul:empty')).toHaveCount(0);
  }
});

test('流程搜索目录与主列表一致，空结果没有失效目录链接', async ({ page }) => {
  await page.goto('/flows');
  await page.getByRole('searchbox').fill('zzzznonexistent');
  await expect(page.locator('main .empty')).toBeVisible();
  await expect(page.locator('aside nav[aria-label="流程目录"] a')).toHaveCount(0);
  await page.getByRole('searchbox').fill('PPF');
  await expect(page.locator('main .flow').first()).toBeVisible();
  const ids = await page.locator('main .flow').evaluateAll((els) => els.map((el) => `#${el.id}`).sort());
  expect(await page.locator('aside nav[aria-label="流程目录"] a').evaluateAll((els) => els.map((el) => el.getAttribute('href')).sort())).toEqual(ids);
});

test('离线刷新带筛选参数的页面，收藏详情可交互且能返回', async ({ page, context }) => {
  await page.goto('/');
  await workerReady(page);
  await page.evaluate(() => { localStorage.setItem('wash-favorites', JSON.stringify(['C-reset'])); dispatchEvent(new StorageEvent('storage', { key: 'wash-favorites' })); });
  expect(await cacheFavorite(page, 'C-reset')).toEqual(['/p/C-reset']);
  await page.getByRole('searchbox').fill('铁粉');
  await expect(page.locator('main .found').first()).toContainText('铁粉');
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('searchbox')).toHaveValue('铁粉');
  await expect(page.locator('main .card').first()).toBeVisible();
  await page.getByRole('button', { name: '清除全部', exact: true }).click();
  await page.getByRole('button', { name: /^我的常用 1$/ }).click();
  await page.locator('main .card[href^="/p/C-reset"]').click();
  await expect(page.locator('.sh-name:visible')).toHaveText('Reset');
  await expect(page.locator('.sh-stage img')).toBeVisible();
  await expect.poll(() => page.locator('.sh-stage img').evaluate((img) => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await page.getByRole('button', { name: '自定义', exact: true }).click();
  await page.getByRole('textbox', { name: '我的水量' }).fill('1000');
  await expect(page.locator('.cc').first()).toContainText('2 ml');
  // 完整文档导航离线回退，返回列表同样保留收藏筛选。
  await page.goBack();
  await expect(page.locator('main .card')).toHaveCount(1);
  await expect(page.locator('.offline-status')).toBeVisible();
  // 键盘打开同一收藏也应走 HTML 缓存，并携带当前筛选条件。
  const search = page.getByRole('searchbox');
  await search.fill('Reset');
  await search.press('Enter');
  await expect(page).toHaveURL(/\/p\/C-reset\?category=fav&q=Reset$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Reset' })).toBeVisible();
});

test('已访问的品牌目录和独立流程离线可读，组合锚点仍然定位到原文', async ({ page, context }) => {
  await page.goto('/');
  await workerReady(page);
  await page.goto('/brands/labocosmetica');
  await page.locator('a[href="/flows/f-3ph-wash#c-coat"]').click();
  await expect(page.locator('#c-coat')).toBeInViewport();
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('#c-coat')).toBeInViewport();
  await page.locator('.page-nav a[href="/brands/labocosmetica"]').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Labocosmetica 产品目录');
});

test('未缓存详情离线有明确回退，RSC 缓存不会返回 HTML', async ({ page, context }) => {
  await page.goto('/');
  await workerReady(page);
  await context.setOffline(true);
  const rsc = await page.evaluate(async () => {
    const response = await fetch('/p/not-cached?_rsc=never-seen', { headers: { RSC: '1' } });
    return { status: response.status, type: response.headers.get('content-type'), body: await response.text() };
  });
  expect(rsc.status).toBe(503);
  expect(rsc.type).not.toContain('text/html');
  await page.goto('/p/not-cached');
  await expect(page.getByRole('heading', { name: '这个页面尚未缓存' })).toBeVisible();
  await page.getByRole('link', { name: '返回产品速查' }).click();
  await expect(page.locator('main .card').first()).toBeVisible();
});

test('手机布局与产品图片替代文字', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?q=铁粉');
  await expect(page.locator('main .card').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.locator('img:not([alt]), img[alt=""]')).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('mobile.png') });
});

test('重新载入列表以后，前进到旧的产品记录仍显示正确详情', async ({ page }) => {
  await page.goto('/');
  const card = page.locator('main .card').first();
  const href = await card.getAttribute('href');
  const name = await card.locator('.nm').innerText();
  await card.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('main .card').first()).toBeVisible();
  await page.goForward();
  await expect(page).toHaveURL(new URL(href!, page.url()).href);
  await expect(page.locator('.sh-name:visible')).toHaveText(name);
});

test('考赫官方瓶身缩写可直接搜到对应产品并排在首位，卡片、详情与流程均有展示', async ({ page }) => {
  await page.goto('/');
  const search = page.getByRole('searchbox');
  for (const [query, id, code, name] of [
    ['Po', 'K-pol-star', 'Po', 'Pol Star'],
    ['H9₀₂', 'K-heavy-cut-h902', 'H9.02', 'Heavy Cut H9.02'],
    ['Cg₀₁', 'K-ceramic-glass-cg001', 'Cg0.01', 'Ceramic Glass Cg0.01'],
    ['S0.02', 'K-spray-sealant', 'S0.02', 'Spray Sealant'],
    ['s003', 'K-hydro-foam-sealant', 'S0.03', 'Hydro Foam Sealant'],
    ['Gs', 'K-green-star', 'Gs', 'Green Star'],
    ['Gla', 'K-glas-star', 'Gla', 'Glas Star'],
    ['Mzr', 'K-mehrzweckreiniger', 'Mzr', 'Mehrzweckreiniger'],
    ['Qs+', 'K-quick-shine-plus', 'Qs+', 'Quick & Shine +'],
  ] as const) {
    await search.fill(query);
    const first = page.locator('.results .card').first();
    await expect(first, query).toHaveAttribute('href', new RegExp(`^/p/${id}\\?`));
    await expect(first.locator('.code'), query).toHaveText(code);
    if (code === 'Po') await expect(first).toHaveAccessibleName(/Koch Po Pol Star/);
    if (code === 'H9.02') await expect(first).toHaveAccessibleName(/Koch Heavy Cut H9\.02/);
    await expect(first.locator('.nm'), query).toHaveText(name);
  }
  await page.locator('.results .card').first().click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.sh-tag .code')).toHaveText('Qs+');
  await expect(dialog.locator('.sh-name')).toHaveText('Quick & Shine +');
  await page.goto('/flows?q=S0.02');
  const flow = page.locator('article#f-k-ceramic');
  await expect(flow).toBeVisible();
  await expect(flow.locator('.pc[href^="/p/K-spray-sealant"] .code')).toHaveText('S0.02');
  await search.fill('Po');
  await expect(page.locator('#f-k-int .pc[href^="/p/K-pol-star"] .code').first()).toHaveText('Po');
  await page.goto('/p/K-pol-star');
  await expect(page).toHaveTitle(/^Pol Star \(Po\)/);
});
