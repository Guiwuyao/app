import { cycle, holdEnd, inhale, phaseAt } from './phase';
import { requiredElement } from '../../utils/dom';

const phaseLabel = requiredElement('text-display');
const countdown = requiredElement('phase-time');
const circle = requiredElement('outer-circle');
const toggle = requiredElement('start-btn');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const easing = 'cubic-bezier(0.4, 0, 0.2, 1)';
let started: number | undefined;
let timeout: number | undefined;
let animation: Animation | undefined;

function refresh() {
    clearTimeout(timeout);
    if (started === undefined || document.hidden) return;

    const { offset, label, ms } = phaseAt(Date.now() - started);
    if (phaseLabel.textContent !== label) phaseLabel.textContent = label;
    countdown.textContent = `${Math.ceil(ms / 1000)} 秒`;

    if (!reduced.matches && typeof circle.animate === 'function') {
        animation ??= circle.animate([
            { transform: 'scale(0.4)', offset: 0, easing },
            { transform: 'scale(1)', offset: inhale / cycle },
            { transform: 'scale(1.05)', offset: holdEnd / cycle, easing },
            { transform: 'scale(0.4)', offset: 1 },
        ], { duration: cycle, iterations: Infinity });
        const current = Number(animation.currentTime) % cycle;
        if (Math.abs(current - offset) > 50) animation.currentTime = offset;
    }
    timeout = window.setTimeout(refresh, ms % 1000 || 1000);
}

function suspend() {
    clearTimeout(timeout);
    animation?.cancel();
    animation = undefined;
}

function stop() {
    suspend();
    started = undefined;
    phaseLabel.textContent = '准备';
    countdown.textContent = '';
    toggle.textContent = '开始';
}

toggle.addEventListener('click', () => {
    if (started !== undefined) return stop();
    started = Date.now();
    toggle.textContent = '停止';
    refresh();
});

document.addEventListener('visibilitychange', () => {
    if (document.hidden) suspend();
    else refresh();
});
reduced.addEventListener('change', () => {
    suspend();
    refresh();
});
window.addEventListener('pagehide', stop);
