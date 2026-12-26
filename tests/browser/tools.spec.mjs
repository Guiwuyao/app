import { test, expect, api, quote } from './site.mjs';
import { questions } from '../../src/tools/inspiration/questions.ts';

test('抽题、键盘复制及拒绝权限', async ({ page }) => {
    await page.goto('apps/Inspiration/index.html');
    await page.locator('#draw-btn').press('Space');
    const text = await page.locator('#question-display').textContent();
    expect(questions).toContain(text);
    await page.locator('#copy-btn').press('Enter');
    await expect(page.locator('#copy-status')).toHaveText('已复制');
    expect(await page.evaluate(() => window.copied)).toBe(text);
    await page.evaluate(() => { window.denyCopy = true; });
    await page.locator('#copy-btn').click();
    await expect(page.locator('#copy-status')).toHaveText('复制失败');
});

test('一言失败、空数据、重试、出处与复制', async ({ page }) => {
    const replies = [{ status: 503, body: '' }, { json: { hitokoto: '  ' } }, { json: quote }];
    await page.route(api, route => route.fulfill(replies.shift()));
    await page.goto('apps/Hitokoto/index.html');
    const refresh = page.locator('#refresh-btn');
    const copy = page.locator('#copy-btn');
    const text = page.locator('#hitokoto-text');
    for (let i = 0; i < 2; i++) {
        await expect(text).toContainText('获取失败');
        await expect(copy).toBeDisabled();
        await expect(refresh).toBeEnabled();
        await refresh.press('Enter');
    }
    await expect(text).toHaveText(quote.hitokoto);
    await expect(refresh).toBeFocused();
    await expect(page.locator('#hitokoto-link')).toHaveAttribute('href', 'https://hitokoto.cn?uuid=a%26b');
    await copy.click();
    expect(await page.evaluate(() => window.copied)).toBe(quote.hitokoto);
});

test('一言连续刷新避开缓存，重复时只补取一次，同步更新出处与复制内容', async ({ page }) => {
    const next = { hitokoto: '新的句子', from_who: '新作者', uuid: 'next' };
    const replies = [quote, quote, next, next, next];
    const urls = [];
    await page.clock.setFixedTime(new Date('2026-01-01T00:00:00Z'));
    await page.route(api, route => {
        urls.push(route.request().url());
        return route.fulfill({ json: replies.shift() });
    });
    await page.goto('apps/Hitokoto/index.html');
    const refresh = page.locator('#refresh-btn');
    const text = page.locator('#hitokoto-text');
    await expect(text).toHaveText(quote.hitokoto);
    await refresh.click();
    await expect(text).toHaveText(next.hitokoto);
    await expect(page.locator('#hitokoto-author')).toContainText(next.from_who);
    await expect(page.locator('#hitokoto-link')).toHaveAttribute('href', 'https://hitokoto.cn?uuid=next');
    await page.locator('#copy-btn').click();
    expect(await page.evaluate(() => window.copied)).toBe(next.hitokoto);
    await refresh.click();
    await expect(page.locator('#hitokoto-author')).toContainText('未获取到新句子');
    await expect(refresh).toBeEnabled();
    await expect(text).toHaveText(next.hitokoto);
    expect(urls).toHaveLength(5);
    expect(new Set(urls.map(url => new URL(url).searchParams.get('t'))).size).toBe(5);
});

test('一言慢响应提示、超时和恢复', async ({ page }) => {
    await page.clock.install();
    await page.route(api, () => {}, { times: 1 });
    await page.goto('apps/Hitokoto/index.html');
    const text = page.locator('#hitokoto-text');
    await page.clock.fastForward(2600);
    await expect(text).toContainText('连接较慢');
    await expect(page.locator('#refresh-btn')).toBeDisabled();
    await page.clock.fastForward(8000);
    await expect(text).toContainText('请求超时');
    await page.locator('#refresh-btn').click();
    await expect(text).toHaveText(quote.hitokoto);
});

test('番茄钟暂停余量、刷新恢复、模式切换、延迟到期与重置', async ({ page }) => {
    // 保留原生 PerformanceNavigationTiming，让刷新和新访问仍可区分。
    await page.addInitScript(() => {
        window.AudioContext = undefined;
        Date.now = () => Date.UTC(2026, 0, 1) + Number(sessionStorage.elapsed || 0);
    });
    await page.goto('apps/Pomodoro/index.html');
    const toggle = page.locator('#toggle-btn');
    const time = page.locator('#time-display');
    const rest = page.locator('#mode-break');
    const jump = ms => page.evaluate(value => {
        sessionStorage.elapsed = value;
        document.dispatchEvent(new Event('visibilitychange'));
    }, ms);
    await toggle.click();
    await jump(1750);
    await expect(time).toHaveText('24:59');
    await page.locator('#mode-work').click();
    await expect(toggle).toHaveText('暂停');
    await toggle.click();
    await page.reload();
    await expect(toggle).toHaveText('继续');
    await jump(3000);
    await toggle.click();
    await jump(3250);
    await expect(time).toHaveText('24:58');
    await rest.click();
    await expect(time).toHaveText('05:00');
    await expect(rest).toHaveAttribute('aria-pressed', 'true');
    await toggle.click();
    await page.reload();
    await expect(toggle).toHaveText('暂停');
    await jump(310000);
    await expect(page.locator('#timer-message')).toContainText('休息结束');
    await expect(page).toHaveTitle(/^25:00/);
    await expect(toggle).toHaveText('开始');
    await toggle.click();
    await page.locator('#reset-btn').click();
    await jump(2000000);
    await expect(time).toHaveText('25:00');
    await expect(page.locator('#timer-message')).not.toContainText('完成');
    await toggle.click();
    await jump(2005000);
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
    await jump(2100000);
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
    await expect(toggle).toHaveText('继续');
    await expect(time).toHaveText('24:55');
    await page.reload();
    await expect(time).toHaveText('24:55');
    await toggle.click();
    await jump(2100000 + 86400000);
    await expect(time).toHaveText('05:00');
    await expect(toggle).toHaveText('开始');
    await expect(page.locator('#timer-message')).toContainText('专注完成');
    await jump(2100000 + 2 * 86400000);
    await expect(time).toHaveText('05:00');
});

test('呼吸跨多轮、动态减少动效与停止重启', async ({ page }) => {
    await page.clock.install();
    await page.goto('apps/Breath/index.html');
    const toggle = page.locator('#start-btn');
    const label = page.locator('#text-display');
    const animated = () => page.locator('#outer-circle').evaluate(el => el.getAnimations().length);
    await toggle.click();
    await expect(label).toHaveText('吸气');
    await page.clock.fastForward(19000 * 10000 + 4200);
    await expect(label).toHaveText('屏息');
    await expect.poll(animated).toBe(1);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect.poll(animated).toBe(0);
    await page.clock.fastForward(7000);
    await expect(label).toHaveText('呼气');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect.poll(animated).toBe(1);
    await toggle.click();
    await expect(label).toHaveText('准备');
    await toggle.click();
    await expect(label).toHaveText('吸气');
    await expect(page.locator('#phase-time')).toHaveText('4 秒');
});

test('星空隐藏后停绘，恢复后继续，减少动效时只绘静帧', async ({ page }) => {
    await page.addInitScript(() => {
        window.framesDrawn = 0;
        const clear = CanvasRenderingContext2D.prototype.clearRect;
        CanvasRenderingContext2D.prototype.clearRect = function (...args) {
            if (this.canvas.id === 'particle-canvas') window.framesDrawn++;
            return clear.apply(this, args);
        };
    });
    await page.goto('./');
    const count = () => page.evaluate(() => window.framesDrawn);
    const hidden = value => page.evaluate(flag => {
        Object.defineProperty(document, 'hidden', { configurable: true, value: flag });
        document.dispatchEvent(new Event('visibilitychange'));
    }, value);
    const checkStopped = async () => {
        const before = await count();
        await page.evaluate(() => new Promise(resolve => {
            let left = 12;
            function tick() {
                if (--left) requestAnimationFrame(tick);
                else resolve();
            }
            requestAnimationFrame(tick);
        }));
        expect(await count()).toBe(before);
    };
    await expect.poll(count).toBeGreaterThan(2);
    await hidden(true);
    await checkStopped();
    const paused = await count();
    await hidden(false);
    await expect.poll(count).toBeGreaterThan(paused + 1);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(async () => checkStopped()).toPass({ timeout: 3000 });
    const still = await count();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect.poll(count).toBeGreaterThan(still + 1);
});

test.describe('触屏和高像素密度', () => {
    test.use({ hasTouch: true, deviceScaleFactor: 2, viewport: { width: 2560, height: 1440 } });
    test('星空预算、木鱼连击、减少动效与后台清理', async ({ page }) => {
        await page.goto('apps/Muyu/index.html');
        const canvas = page.locator('#particle-canvas');
        await expect(canvas).toHaveAttribute('width', '1920');
        await expect(canvas).toHaveAttribute('height', '1080');
        await page.setViewportSize({ width: 390, height: 844 });
        await expect(canvas).toHaveAttribute('width', '390');
        const avatar = page.locator('#avatar');
        await avatar.tap();
        await expect(page.locator('canvas')).toHaveCount(2);
        const counts = await avatar.evaluate(el => {
            for (let i = 0; i < 40; i++) {
                el.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
            }
            return ['.praise', '.click-ripple'].map(selector => document.querySelectorAll(selector).length);
        });
        expect(counts[0]).toBe(6);
        expect(counts[1]).toBeLessThanOrEqual(2);
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await expect(page.locator('.click-ripple, .praise')).toHaveCount(0);
        await avatar.press('Space');
        await expect(page.locator('.praise')).toHaveCount(1);
        await expect(page.locator('canvas')).toHaveCount(1);
        await page.evaluate(() => {
            Object.defineProperty(document, 'hidden', { value: true });
            document.dispatchEvent(new Event('visibilitychange'));
        });
        await expect(page.locator('.praise')).toHaveCount(0);
        await expect(page.locator('#sound')).toHaveJSProperty('paused', true);
    });
});
