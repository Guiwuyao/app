import { test, expect } from './site.mjs';
import { tools } from '../../src/data/tools.ts';

test('全部入口两轮往返、前进后退', async ({ page, baseURL }) => {
    await page.goto('./');
    for (let round = 0; round < 2; round++) {
        for (const tool of tools) {
            await page.locator(`a[href="/app/${tool.path}"]`).click();
            await expect(page).toHaveURL(baseURL + tool.path);
            await page.locator('.btn-back').click();
            await expect(page).toHaveURL(baseURL);
        }
    }
    await page.goBack();
    await expect(page).toHaveURL(baseURL + tools.at(-1).path);
    await page.goForward();
    await expect(page.locator('.glass-card')).toHaveCount(tools.length);
});

test('键盘进入，正常过渡与减少动效', async ({ page, browserName }) => {
    await page.addInitScript(() => {
        window.addEventListener('pagereveal', async event => {
            if (event.viewTransition) await event.viewTransition.ready;
            window.effects = document.getAnimations().map(animation => animation.animationName);
        });
    });
    for (const reducedMotion of ['no-preference', 'reduce']) {
        await page.emulateMedia({ reducedMotion });
        await page.goto('./');
        const link = page.getByRole('link').first();
        // Windows 上的 Playwright WebKit 默认不把链接纳入 Tab 顺序。
        if (browserName === 'webkit') await link.focus();
        else await page.keyboard.press('Tab');
        await expect(page.locator('.glass-card').first()).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(page.locator('.btn-back')).toBeVisible();
        if (!await page.evaluate(() => 'PageRevealEvent' in window)) {
            await page.locator('.btn-back').press('Enter');
            await expect(page.locator('.glass-card')).toHaveCount(tools.length);
            continue;
        }
        await page.waitForFunction(() => Array.isArray(window.effects));
        const names = await page.evaluate(() => window.effects);
        expect(names.includes('enter-content')).toBe(reducedMotion === 'no-preference');
    }
});

test.describe('无脚本', () => {
    test.use({ javaScriptEnabled: false });
    test('首页仍可进入并返回', async ({ page }) => {
        await page.goto('./');
        await expect(page.locator('.glass-card')).toHaveCount(tools.length);
        await page.locator('.glass-card').first().click();
        await page.locator('.btn-back').press('Enter');
        await expect(page.locator('.glass-card')).toHaveCount(tools.length);
    });
});

for (const path of ['index.html', ...tools.map(tool => tool.path)]) {
    test(`${path} 直达、刷新、布局与可访问性`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(path);
        await expect(page.locator('main h1')).toBeVisible();
        await page.reload();
        await expect(page.locator('#particle-canvas')).toHaveAttribute('width', '1280');
        await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
        for (const [width, height] of [[320,568], [360,800], [390,844], [430,932], [768,1024], [1366,768], [1920,1080], [844,390]]) {
            await page.setViewportSize({ width, height });
            const issues = await page.evaluate(() => {
                const bad = [];
                if (document.documentElement.scrollWidth > innerWidth) bad.push('横向溢出');
                for (const el of document.querySelectorAll('main, h1, a, button, .glass-card, #time-display, .actions, .tool-content')) {
                    if (!el.offsetWidth) continue;
                    const box = el.getBoundingClientRect();
                    if (box.left < -0.5 || box.right > innerWidth + 0.5 || el.scrollWidth > el.clientWidth + 2 ||
                        (el.matches('a,button') && Math.min(box.width, box.height) < 43.9) ||
                        (el.matches('button') && box.bottom > innerHeight)) bad.push(el.id || el.className);
                }
                return bad;
            });
            expect(issues, `${width}×${height}`).toEqual([]);
            if ([390, 1366].includes(width)) {
                const violations = await page.evaluate(async () => {
                    const result = await window.axe.run(document, { runOnly: { type: 'tag',
                        values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } });
                    return result.violations.map(v => [v.id, v.nodes.map(n => n.target)]);
                });
                expect(violations, String(width)).toEqual([]);
            }
        }
    });
}
