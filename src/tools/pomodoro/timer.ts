import { duration, remaining, type Clock, type Mode } from './clock';
import { requiredElement } from '../../utils/dom';
import { prepareSound, playSound, closeSound } from './sound';

const display = requiredElement('time-display');
const toggle = requiredElement('toggle-btn');
const work = requiredElement('mode-work');
const rest = requiredElement('mode-break');
const message = requiredElement('timer-message');
const intro = message.textContent;

let clock: Clock = { state: 'ready', mode: 'work' };
let timeout: number | undefined;

// 每个历史条目独立。只在刷新或浏览器回收标签后恢复，不从其他工具继承进度。
function restore() {
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (navigation?.type !== 'reload' && !('wasDiscarded' in document && document.wasDiscarded)) return;
    const saved = history.state?.pomodoro;
    if (saved?.mode !== 'work' && saved?.mode !== 'rest') return;
    const mode: Mode = saved.mode;
    if (saved.state === 'running' && Number.isFinite(saved.deadline)) {
        clock = { state: 'running', mode, deadline: saved.deadline };
    } else if (saved.state === 'paused' && Number.isFinite(saved.remaining)
        && saved.remaining > 0 && saved.remaining <= duration[mode]) {
        clock = { state: 'paused', mode, remaining: saved.remaining };
    } else {
        clock = { state: 'ready', mode };
    }
}

function renderTime(ms: number) {
    const seconds = Math.ceil(ms / 1000);
    const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');
    const time = `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
    display.textContent = time;
    document.title = `${time} | 极简番茄钟`;
}

function updateControls() {
    const running = clock.state === 'running';
    toggle.textContent = running ? '暂停' : clock.state === 'paused' ? '继续' : '开始';
    toggle.classList.toggle('primary-btn', !running);
    const active = clock.mode === 'work' ? work : rest;
    for (const button of [work, rest]) {
        const selected = button === active;
        button.classList.toggle('active', selected);
        button.setAttribute('aria-pressed', String(selected));
    }
}

// 仅在状态改变时写入，避免每秒修改历史记录。
function change(next: Clock, text = intro) {
    clock = next;
    try {
        history.replaceState({ ...history.state, pomodoro: clock }, '');
    } catch {
        // 浏览器限制历史写入时，当前页面仍可计时。
    }
    message.textContent = text;
    updateControls();
    sync();
}

function sync() {
    clearTimeout(timeout);
    const ms = remaining(clock, Date.now());
    if (clock.state === 'running' && ms === 0) {
        const finishedWork = clock.mode === 'work';
        change({ state: 'ready', mode: finishedWork ? 'rest' : 'work' },
            finishedWork ? '专注完成，准备休息。' : '休息结束，准备专注。');
        playSound();
        return;
    }
    renderTime(ms);
    // 回调只负责唤醒界面。对齐下一次显示变化，保留暂停时不足一秒的余量。
    if (clock.state === 'running') timeout = window.setTimeout(sync, ms % 1000 || 1000);
}

function reset(mode: Mode) {
    closeSound();
    change({ state: 'ready', mode });
}

toggle.addEventListener('click', () => {
    const ms = remaining(clock, Date.now());
    if (clock.state === 'running') {
        if (!ms) return sync();
        closeSound();
        change({ state: 'paused', mode: clock.mode, remaining: ms });
    } else {
        const deadline = Date.now() + ms;
        prepareSound();
        change({ state: 'running', mode: clock.mode, deadline });
    }
});
requiredElement('reset-btn').addEventListener('click', () => reset(clock.mode));
work.addEventListener('click', () => { if (clock.mode !== 'work') reset('work'); });
rest.addEventListener('click', () => { if (clock.mode !== 'rest') reset('rest'); });

document.addEventListener('visibilitychange', () => {
    if (!document.hidden) sync();
});
window.addEventListener('pageshow', event => {
    // 返回缓存页面后同步暂停快照，防止再次刷新时误用离开前的截止时间。
    if (event.persisted && clock.state === 'paused') change(clock);
    else sync();
});
window.addEventListener('pagehide', () => {
    clearTimeout(timeout);
    closeSound();
    // 历史缓存返回时保持暂停。刷新产生的新文档仍可按原截止时间恢复。
    if (clock.state === 'running') {
        const ms = remaining(clock, Date.now());
        if (ms > 0) clock = { state: 'paused', mode: clock.mode, remaining: ms };
        updateControls();
    }
});

restore();
updateControls();
sync();
