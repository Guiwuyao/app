import test from 'node:test';
import assert from 'node:assert/strict';
import { remaining } from '../../src/tools/pomodoro/clock.ts';
import { phaseAt } from '../../src/tools/breath/phase.ts';
import { tools } from '../../src/data/tools.ts';
import { questions } from '../../src/tools/inspiration/questions.ts';

test('番茄钟默认时长和暂停余量不随时间变化', () => {
    assert.equal(remaining({ state: 'ready', mode: 'work' }, 50), 1500000);
    assert.equal(remaining({ state: 'ready', mode: 'rest' }, 50), 300000);
    assert.equal(remaining({ state: 'paused', mode: 'rest', remaining: 359 }, 999999), 359);
});

test('按截止时间计算，跨过截止点或系统时钟回拨时限制范围', () => {
    const clock = { state: 'running', mode: 'rest', deadline: 400000 };
    assert.equal(remaining(clock, 0), 300000);
    assert.equal(remaining(clock, 399999), 1);
    assert.equal(remaining(clock, 400000), 0);
    assert.equal(remaining(clock, 420000), 0);
});

test('呼吸阶段在 4、11、19 秒精确切换，跨轮后保留毫秒余量', () => {
    for (const [time, label, ms] of [
        [-1, '吸气', 4000], [0, '吸气', 4000], [3999, '吸气', 1],
        [4000, '屏息', 7000], [10999, '屏息', 1], [11000, '呼气', 8000],
        [18999, '呼气', 1], [19000, '吸气', 4000], [19000 * 80 + 4750, '屏息', 6250],
    ]) {
        assert.deepEqual(phaseAt(time), { offset: Math.max(0, time) % 19000, label, ms });
    }
});

test('保留历史入口，注册表标识、路径唯一，题库完整', () => {
    assert.equal(new Set(tools.map(tool => tool.id)).size, tools.length);
    const paths = tools.map(tool => tool.path);
    assert.equal(new Set(paths).size, tools.length);
    for (const name of ['Breath', 'Hitokoto', 'Inspiration', 'Muyu', 'Pomodoro']) {
        assert.ok(paths.includes(`apps/${name}/index.html`), name);
    }
    assert.equal(questions.length, 666);
    assert.ok(questions.every(text => text.trim().length > 0));
});
