import { test, expect, api, quote } from './site.mjs';
import { tools } from '../../src/data/tools.ts';

test.use({
    hasTouch: true,
    isMobile: async ({ browserName }, use) => use(browserName !== 'firefox'),
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    reducedMotion: 'reduce',
});

for (const [orientation, width, height] of [['竖屏', 390, 844], ['横屏', 844, 390]]) {
    test.describe(orientation, () => {
        test.use({ viewport: { width, height } });
        test('手机触控模拟：进入全部工具、操作并返回', async ({ page }) => {
            await checkTools(page, width);
        });
    });
}

async function checkTools(page, width) {
    test.setTimeout(60000);
    const actions = {
        Inspiration: ['#draw-btn', '#copy-btn'],
        Breath: ['#start-btn', '#text-display', '吸气'],
        Pomodoro: ['#mode-break', '#time-display', '05:00'],
        Muyu: ['#avatar', '#praise-status'],
        Hitokoto: ['#copy-btn', '#copy-status', '已复制'],
    };
    await page.route(api, route => route.fulfill({ json: { ...quote, hitokoto: 'LongQuote'.repeat(40) } }));
    await page.goto('./');
    for (const tool of tools) {
        await page.locator(`a[href="/app/${tool.path}"]`).tap();
        const [button, output, text] = actions[tool.path.split('/')[1]];
        await expect(page.locator(button)).toBeEnabled();
        await expect(page.locator('#particle-canvas')).toHaveAttribute('width', String(width));
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        await page.locator(button).tap();
        if (button === '#draw-btn') await expect(page.locator(output)).toBeVisible();
        if (text) await expect(page.locator(output)).toHaveText(text);
        else await expect(page.locator(output)).toHaveText(/\S/);
        await page.locator('.btn-back').tap();
        await expect(page.locator('.glass-card')).toHaveCount(tools.length);
    }
}

test('跨页后立即旋转，抽题与返回仍可用', async ({ page }) => {
    test.setTimeout(60000);
    for (const reducedMotion of ['reduce', 'no-preference']) {
        await page.emulateMedia({ reducedMotion });
        await page.goto('./');
        await page.locator('a[href*="/Inspiration/"]').tap();
        await expect(page.locator('#draw-btn')).toBeEnabled();
        await page.waitForLoadState();
        await page.setViewportSize({ width: 844, height: 390 });
        await page.locator('#draw-btn').tap();
        await expect(page.locator('#copy-btn')).toBeVisible();
        await page.locator('.btn-back').tap();
        await expect(page.locator('.glass-card')).toHaveCount(tools.length);
        await page.waitForLoadState();
        await page.setViewportSize({ width: 390, height: 844 });
        await expect(page.locator('#particle-canvas')).toHaveAttribute('width', '390');
    }
});

test('计时中切换横竖屏，保留模式与截止时间', async ({ page }) => {
    await page.goto('apps/Pomodoro/index.html');
    await page.locator('#mode-break').tap();
    await page.locator('#toggle-btn').tap();
    await expect(page.locator('#toggle-btn')).toHaveText('暂停');
    const deadline = await page.evaluate(() => history.state.pomodoro.deadline);
    for (const [width, height] of [[844, 390], [390, 844]]) {
        await page.setViewportSize({ width, height });
        await expect(page.locator('#particle-canvas')).toHaveAttribute('width', String(width));
        await expect(page.locator('#mode-break')).toHaveAttribute('aria-pressed', 'true');
        expect(await page.evaluate(() => history.state.pomodoro.deadline)).toBe(deadline);
    }
    await page.locator('#toggle-btn').tap();
    await expect(page.locator('#toggle-btn')).toHaveText('继续');
});
