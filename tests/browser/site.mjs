import { test as base, expect } from '@playwright/test';

export { expect };
export const api = /^https:\/\/api-hitokoto\.wely\.fun\/api(?:\?t=\d+)?$/;
export const quote = { hitokoto: '山静似太古，日长如小年。', from_who: '唐庚', from: '醉眠', uuid: 'a&b' };

export const test = base.extend({
    baseURL: async ({}, use) => use(process.env.TOOLBOX_TEST_URL),
    page: async ({ page, baseURL }, use) => {
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        page.on('response', response => {
            if (response.url().startsWith(new URL(baseURL).origin) && response.status() >= 400) {
                errors.push(`${response.status()} ${response.url()}`);
            }
        });
        await page.route('**/*', route => {
            const url = route.request().url();
            if (url.startsWith(baseURL)) return route.continue();
            if (api.test(url)) return route.fulfill({ json: quote });
            if (!url.startsWith('https://cdn.jsdelivr.net/')) errors.push(url);
            return route.abort();
        });
        await page.addInitScript(() => {
            Object.defineProperty(navigator, 'clipboard', { value: {
                async writeText(text) {
                    if (window.denyCopy) throw new Error('denied');
                    window.copied = text;
                },
            } });
        });
        await use(page);
        expect(errors).toEqual([]);
    },
});
