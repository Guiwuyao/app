import assert from 'node:assert/strict';
import { setTimeout as wait } from 'node:timers/promises';
import { preview } from 'astro';
import { chromium } from '@playwright/test';
import { checkOutput } from './artifact.mjs';

checkOutput('dist', '/app/');
const server = await preview({ base: '/app/', server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
let browser;
try {
    browser = await chromium.launch({ channel: process.env.TOOLBOX_BROWSER || 'chrome' });
    const baseURL = `http://127.0.0.1:${server.port}/app/`;
    const errors = [];
    async function open(name) {
        const page = await browser.newPage({ baseURL, viewport: { width: 390, height: 844 } });
        page.on('pageerror', error => errors.push(error.message));
        page.on('crash', () => errors.push(name));
        await page.route(/^https:/, route => route.abort());
        await page.goto(`apps/${name}/index.html`);
        return page;
    }
    const [timer, breath, fish] = await Promise.all(['Pomodoro', 'Breath', 'Muyu'].map(open));
    await timer.click('#mode-break');
    await timer.click('#toggle-btn');
    const { deadline } = await timer.evaluate(() => history.state.pomodoro);
    await breath.click('#start-btn');
    const start = Date.now();
    let taps = 0;
    let maxDrift = 0;
    const samples = [];
    while (Date.now() - start < 302000) {
        const counts = await fish.evaluate(() => {
            const avatar = document.querySelector('#avatar');
            for (let i = 0; i < 10; i++) avatar.click();
            return [document.querySelectorAll('.praise').length, document.querySelectorAll('canvas').length];
        });
        assert.equal(counts[0], 6);
        assert.ok(counts[1] <= 2);
        taps += 10;
        const [now, display, state] = await timer.evaluate(() =>
            [Date.now(), document.querySelector('#time-display').textContent, history.state.pomodoro.state]);
        if (state === 'running') {
            const [min, sec] = display.split(':').map(Number);
            maxDrift = Math.max(maxDrift, Math.abs(min * 60 + sec - Math.ceil((deadline - now) / 1000)));
        }
        const [phase, left, animations] = await breath.evaluate(() => [
            document.querySelector('#text-display').textContent,
            parseInt(document.querySelector('#phase-time').textContent),
            document.querySelector('#outer-circle').getAnimations().length,
        ]);
        assert.equal(animations, 1);
        const offset = { '吸气': 4, '屏息': 11, '呼气': 19 }[phase] - left;
        const distance = Math.abs(offset - ((Date.now() - start) / 1000) % 19);
        assert.ok(Math.min(distance, 19 - distance) < 2, `呼吸偏差 ${distance}`);
        if (Date.now() - start >= samples.length * 60000) {
            samples.push([Date.now() - start, display, phase, left, taps]);
            console.log(samples.at(-1));
        }
        await wait(1000);
    }
    await fish.waitForFunction(() => !document.querySelector('.praise') && document.querySelectorAll('canvas').length === 1);
    assert.equal(await timer.textContent('#time-display'), '25:00');
    assert.match(await timer.textContent('#timer-message'), /休息结束/);
    assert.ok(maxDrift <= 1);
    assert.deepEqual(errors, []);
    console.log({ elapsed: Date.now() - start, taps, maxDrift, errors });
} finally {
    await browser?.close();
    await server.stop();
}
