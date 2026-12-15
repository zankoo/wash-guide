import { expect, test, type Locator, type Page } from '@playwright/test';

test.use({ reducedMotion: 'reduce' });
test.afterEach(async ({ page }) => expect(await page.pageErrors({ filter: 'all' })).toEqual([]));

async function openList(page: Page, url: string) {
  await page.goto(url);
  await expect(page.locator('.bar')).toHaveAttribute('aria-busy', 'false');
  await page.evaluate(() => document.fonts.ready);
}

async function customVolume(page: Page, value: string) {
  await page.locator('.vol button').last().click();
  await page.getByRole('textbox', { name: '我的水量' }).fill(value);
  await page.getByRole('button', { name: '完成' }).click();
}

test('定量配方不出现原液直用，最小水量与非整升水量都按实际数值换算', async ({ page }) => {
  await page.goto('/p/G-restartwash');
  const recipe = page.locator('.dl').filter({ hasText: '40 ml 原液 + 水至 500 ml' });
  await expect(recipe).toHaveCount(1);
  await expect(recipe.locator('.cc')).toHaveCount(0);
  await customVolume(page, '10');
  await expect(recipe.locator('.cc')).toHaveCount(0);

  await page.goto('/p/L-semper');
  await expect(page.locator('.dl .cc')).toHaveText([
    '水 10 ml + 原液 0.01 ml', '水 10 ml + 原液 0.008 ml',
    '水 10 ml + 原液 0.013 ml', '水 10 ml + 原液 0.007 ml',
  ]);
  await customVolume(page, '1049');
  await expect(page.locator('.vol [aria-pressed=true]')).toHaveText('1.049 L');
  await expect(page.locator('.cc').first()).toHaveText('水 1.049 L + 原液 1 ml');
});

test('材质排除贯穿结果、计数与空结果恢复，卡片区分版本与用量', async ({ page }) => {
  await openList(page, '/?brand=C&category=coat&material=glass');
  await expect(page.locator('main .card')).toHaveCount(0);
  await expect(page.locator('.mat-pick option[value=glass]')).toHaveText('玻璃（0）');
  await page.locator('main .empty').getByRole('button', { name: /^去掉材质/ }).click();
  await expect(page.locator('a.card[href^="/p/C-cq-aqua?"]')).toBeVisible();

  await openList(page, '/?q=True+Vue');
  const card = page.locator('a.card[href^="/p/P-true-vue?"]');
  await expect(card.locator('.pill-ctx')).toHaveText('喷雾壶 · 即用版');
  await expect(card.locator('.pill-val')).toHaveText('即用');
});

// 同一个浏览器任务里发出输入和回车，确保旧列表尚未被延迟渲染替换。
async function typeAndSubmit(box: Locator, value: string) {
  await box.evaluate((input, value) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    setter.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  }, value);
}

test('回车使用当前输入及筛选，输入法确认和空结果都不误开旧卡片', async ({ page }) => {
  await openList(page, '/?brand=K&q=Gs');
  const search = page.getByRole('searchbox');
  await expect(page.locator('.results .card').first()).toHaveAttribute('href', /^\/p\/K-green-star\?/);
  await search.dispatchEvent('keydown', { key: 'Enter', isComposing: true });
  await typeAndSubmit(search, 'Gsf');
  await expect(page).toHaveURL(/\/p\/K-gsf\?brand=K&q=Gsf$/);
  await expect(page.getByRole('dialog').locator('.sh-name')).toHaveText('Gentle Snow Foam');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(search).toHaveValue('Gsf');
  await typeAndSubmit(search, 'zz-no-such-product');
  await expect(page.locator('main .empty')).toContainText('zz-no-such-product');
  await expect(page).toHaveURL(/\/\?brand=K&q=zz-no-such-product$/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('产品和流程从页尾搜索回到首项，损坏的锚点和特殊词不影响继续检索', async ({ page }) => {
  for (const [path, query, selector] of [['/', 'Gs', '.results .card'], ['/flows', 'Po', '.flow']]) {
    await openList(page, `${path}#%E0`);
    const search = page.getByRole('searchbox');
    for (const word of ['constructor', '__proto__']) {
      await search.fill(word);
      await expect(page.locator('main .empty')).toContainText(word);
    }
    await search.fill('');
    await expect(page.locator('.bar')).toHaveAttribute('aria-busy', 'false');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await search.fill(query);
    await expect(page.locator('.bar')).toHaveAttribute('aria-busy', 'false');
    const first = page.locator(selector).first();
    await expect(first).toBeInViewport();
    expect(await first.evaluate((el) => el.getBoundingClientRect().top >= document.querySelector('.bar')!.getBoundingClientRect().bottom)).toBe(true);
  }
});

test('带有筛选的旧链接也能打开新增品牌，关闭后仍回到原查询', async ({ page }) => {
  await page.goto('/?brand=G#G-restartwash');
  await expect(page).toHaveURL(/\/p\/G-restartwash\?brand=G$/);
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/\?brand=G$/);
  await expect(page.locator('.active-filters')).toContainText('GYEON');
});

test('搜索框在各布局交界处都保留输入空间，品牌选择器始终可用', async ({ page }) => {
  await openList(page, '/');
  for (const width of [320, 390, 510, 511, 600, 601, 980, 981, 1000, 1024, 1060, 1099, 1100]) {
    await page.setViewportSize({ width, height: 880 });
    const room = await page.getByRole('searchbox').evaluate((input) => {
      const style = getComputedStyle(input);
      return input.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    });
    expect(room, `${width}px 搜索输入区`).toBeGreaterThan(100);
    await expect(page.locator(width < 1100 ? '.brand-pick select' : 'aside .side-sec').first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width}px`).toBe(true);
  }
});

test('分类标题换行后跳转到子分类，标题仍完整显示在吸顶区下方', async ({ page }) => {
  await openList(page, '/');
  for (const width of [640, 768, 1100, 1440]) {
    await page.setViewportSize({ width, height: 880 });
    await page.locator('#cat-acc .subnav a[href="#sub-acc-brush"]').click();
    const heading = page.locator('#sub-acc-brush .sub-h');
    await expect(heading).toBeInViewport({ ratio: 1 });
    await expect.poll(() => heading.evaluate((el) => {
      const h = el.getBoundingClientRect();
      const bar = document.querySelector('#cat-acc .sec-h')!.getBoundingClientRect();
      return h.top >= bar.bottom && h.top - bar.bottom < 24 && document.elementFromPoint(h.left + 4, h.top + 4) === el;
    }), { message: `${width}px 子分类标题` }).toBe(true);
    await page.locator('#cat-acc .sec-more').click();
    await expect(heading).toHaveCount(0);
  }
});

test('320px 面板的分段换算和自定义水量文本都没有被裁掉', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 880 });
  await page.goto('/p/M-all-purpose-cleaner');
  await page.evaluate(() => document.fonts.ready);
  for (const value of ['750', '99999']) {
    await customVolume(page, value);
    const range = page.locator('.dl').filter({ hasText: '发动机舱' }).locator('.cc > span');
    await expect(range).toHaveCount(2);
    if (value === '750') await expect(range.last()).toHaveText('水 750 ml + 原液 250 ml');
    const clipped = await page.locator('.cc > span, .vol button').evaluateAll((nodes) => nodes.filter((el) => {
      const container = el.closest('.dil, .vol')!.getBoundingClientRect();
      const text = document.createRange();
      text.selectNodeContents(el);
      const rect = text.getBoundingClientRect();
      return rect.left < container.left || rect.right > container.right || rect.right > innerWidth;
    }).map((node) => node.textContent));
    expect(clipped, value).toEqual([]);
  }
});

test('手机端收藏危险品后，警示文字与星标都完整可见', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [query, id] of [['Energo', 'L-energo'], ['Triple+Acid+Star', 'K-triple-acid-star']]) {
    await openList(page, `/?q=${query}`);
    const card = page.locator(`a.card[href^="/p/${id}?"]`);
    await card.click();
    await page.getByRole('dialog').getByRole('button', { name: '加入常用' }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(card.locator('.fav-mark')).toBeVisible();
    const separated = await card.locator('.stage').evaluate((stage) => {
      const area = stage.getBoundingClientRect();
      const badge = stage.querySelector('.toxic-mark')!.getBoundingClientRect();
      const star = stage.querySelector('.fav-mark')!.getBoundingClientRect();
      return badge.right <= area.right && badge.bottom <= star.top && star.bottom <= area.bottom;
    });
    expect(separated, id).toBe(true);
  }
});

test('另一标签页增删收藏时，卡片、读屏名称和常用数量同时更新', async ({ page, context }) => {
  await openList(page, '/?q=Gsf');
  const card = page.locator('main .card[href^="/p/K-gsf?"]');
  const count = page.locator('aside .side-fav small');
  const detail = await context.newPage();
  await detail.goto('/p/K-gsf');
  await detail.getByRole('button', { name: '加入常用' }).click();
  await expect(card.locator('.fav-mark')).toBeVisible();
  await expect(card).toHaveAccessibleName(/已加入常用/);
  await expect(count).toHaveText('1');
  await detail.getByRole('button', { name: '已加入常用' }).click();
  await expect(card.locator('.fav-mark')).toHaveCount(0);
  await expect(card).not.toHaveAccessibleName(/已加入常用/);
  await expect(count).toHaveText('0');
  await detail.close();
});

test('在同一批搜索结果中关闭详情不重置阅读位置', async ({ page }) => {
  await openList(page, '/?q=Po');
  const card = page.locator('main .card').nth(40);
  await card.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const before = await page.evaluate(() => scrollY);
  expect(before).toBeGreaterThan(1000);
  await card.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(before, 0);
});

test('流程步骤可以用键盘切换方案，焦点、选中态和内容标签一致', async ({ page }) => {
  await openList(page, '/flows#f-3ph-wash');
  const flow = page.locator('#f-3ph-wash');
  const list = flow.getByRole('tablist', { name: '中性手洗' });
  const tabs = list.getByRole('tab');
  const panel = flow.getByRole('tabpanel').first();
  await tabs.first().focus();
  const last = (await tabs.count()) - 1;
  expect(last).toBeGreaterThan(0);
  for (const [key, index] of [['End', last], ['ArrowRight', 0], ['ArrowLeft', last], ['Home', 0]] as const) {
    await page.keyboard.press(key);
    const target = tabs.nth(index);
    await expect(target).toBeFocused();
    await expect(target).toHaveAttribute('aria-selected', 'true');
    await expect(list.locator('[tabindex="0"]')).toHaveCount(1);
    await expect(panel).toHaveAccessibleName(await target.innerText());
  }
});

for (const mode of ['拒绝访问', '空间不足'] as const) {
  test(`存储${mode}时换算与收藏在本页生效，提示临时状态`, async ({ page }) => {
    await page.addInitScript((mode) => {
      if (mode === '拒绝访问') {
        Object.defineProperty(window, 'localStorage', {
          get() { throw new DOMException('Storage blocked', 'SecurityError'); },
        });
      } else {
        localStorage.setItem('mafra-water', '1000');
        localStorage.setItem('wash-favorites', '["C-reset"]');
        const original = Storage.prototype.setItem;
        window.addEventListener('restore-storage', () => { Storage.prototype.setItem = original; }, { once: true });
        Storage.prototype.setItem = () => { throw new DOMException('Storage full', 'QuotaExceededError'); };
      }
    }, mode);
    await page.setViewportSize({ width: 320, height: 860 });
    await openList(page, '/?q=Semper');
    const card = page.locator('.card[href^="/p/L-semper"]');
    await card.click();
    const dialog = page.getByRole('dialog');
    await customVolume(page, '750');
    await expect(dialog.locator('.cc').first()).toHaveText('水 750 ml + 原液 0.75 ml');
    await expect(dialog.getByRole('status').filter({ hasText: '水量' })).toContainText('刷新后将丢失');
    await dialog.getByRole('button', { name: '加入常用', exact: true }).click();
    await expect(dialog.locator('.fav')).toHaveAttribute('aria-pressed', 'true');
    await expect(dialog.getByRole('status').filter({ hasText: '常用' })).toContainText('刷新后将丢失');
    await page.keyboard.press('Escape');
    await expect(card.locator('.fav-mark')).toBeVisible();
    await card.click();
    await expect(dialog.locator('.vol [aria-pressed=true]')).toHaveText('750 ml');

    if (mode === '空间不足') {
      const keys = await page.evaluate(() => [localStorage.getItem('mafra-water'), localStorage.getItem('wash-favorites')]);
      expect(keys).toEqual(['1000', '["C-reset"]']);
      await page.evaluate(() => window.dispatchEvent(new Event('restore-storage')));
      await dialog.getByRole('button', { name: '2L', exact: true }).click();
      await dialog.locator('.fav').click();
      await expect(dialog.locator('.save-note')).toHaveCount(0);
      expect(await page.evaluate(() => localStorage.getItem('mafra-water'))).toBe('2000');
      expect(await page.evaluate(() => localStorage.getItem('wash-favorites'))).toBe('["C-reset"]');
    }
  });
}

test('标签页同步已保存水量，编辑时保留当前输入，无效草稿不显示旧用量', async ({ page, context }) => {
  const other = await context.newPage();
  await page.goto('/p/L-semper');
  await other.goto('/p/K-green-star');
  await customVolume(other, '1049');
  await expect(page.locator('.vol [aria-pressed=true]')).toHaveText('1.049 L');
  await page.locator('.vol button').last().click();
  const draft = page.getByRole('textbox', { name: '我的水量' });
  await draft.fill('750');
  await expect(other.locator('.vol [aria-pressed=true]')).toHaveText('750 ml');
  await other.getByRole('button', { name: '2L', exact: true }).click();
  await expect(page.locator('.cc').first()).toHaveText('水 750 ml + 原液 0.75 ml');
  await draft.fill('999999');
  await expect(draft).toHaveAttribute('aria-invalid', 'true');
  await expect(draft).toHaveAccessibleDescription('请输入 10 ml 到 100 L 之间的水量');
  await expect(page.locator('.cc')).toHaveCount(0);
  await expect(page.getByRole('button', { name: '完成' })).toBeDisabled();
  await page.getByRole('button', { name: '收起' }).click();
  await expect(page.locator('.vol [aria-pressed=true]')).toHaveText('2L');
  await expect(page.locator('.cc').first()).toHaveText('水 2 L + 原液 2 ml');
  await other.evaluate(() => localStorage.clear());
  await expect(page.locator('.vol [aria-pressed=true]')).toHaveText('常用');
  await other.close();
});

test('倒序区间、三个独立备选与按瓶盖计量的原文和换算一致', async ({ page }) => {
  await page.goto('/p/C-rinsex');
  await customVolume(page, '1.5L');
  const range = page.locator('.dl').first();
  await expect(range.locator('.rv')).toHaveText('1:300 – 1:150');
  await expect(range.locator('.cc > span')).toHaveText(['水 1.5 L + 原液 5 ml', '水 1.5 L + 原液 10 ml']);

  await page.goto('/p/M-all-purpose-cleaner');
  const choices = page.locator('.dl').filter({ hasText: '1:3 / 1:10 / 1:20' });
  await expect(choices.locator('.cc > span')).toHaveText([
    '水 1.5 L + 原液 500 ml', '水 1.5 L + 原液 150 ml', '水 1.5 L + 原液 75 ml',
  ]);

  await page.goto('/p/M-black-wrap-shampoo');
  await expect(page.locator('.dl .rn').first()).toHaveText('约 1:300');
  await expect(page.locator('.dl .cc')).toHaveCount(0);
  await expect(page.getByRole('group', { name: '按水量换算' })).toHaveCount(0);
});

test('多种工具、同一产品的不同场景、组合与分支都保留完整说明', async ({ page }) => {
  await openList(page, '/flows');
  await expect(page.locator('#f-m-ext')).toContainText('轮毂 1:3–1:10 · PA壶 冬 1:5 / 夏 1:10');
  await expect(page.locator('#c-ppf')).toContainText('RENOVA 1:200（深度清洁 1:50） · SÀTINO 1:60');
  await expect(page.locator('#c-k-tyre-trim')).toContainText('Hydro Plast Care：原液–1:1 高光 · 1:2 中光 · 1:3 缎面 · 1:4 自然');
  await expect(page.locator('#f-2ph-plus .branch')).toContainText('贴 PPF 前追加');
  await expect(page.locator('#f-2ph-plus .branch a[href^="/p/L-lubrifica"]')).toHaveCount(1);
  await expect(page.locator('main')).not.toContainText('[object Object]');
});
