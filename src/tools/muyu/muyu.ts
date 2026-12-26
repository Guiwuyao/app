import confetti from 'canvas-confetti';
import { requiredElement } from '../../utils/dom';

const avatar = requiredElement('avatar');
const status = requiredElement('praise-status');
const audio = requiredElement('sound');
if (!(audio instanceof HTMLAudioElement)) throw new Error('缺少木鱼音频');
const sound = audio;
const praises = ['真棒！🎉', '哈哈哈哈 😂', '喔😲', '不错🫡'];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const visible = new Map<HTMLElement, number>();
let lastBurst = -Infinity;
let lastTap = -Infinity;
let lastSound = -Infinity;
let lastBounce = -Infinity;
let bounce: Animation | undefined;

function removePraise(node: HTMLElement) {
    clearTimeout(visible.get(node));
    visible.delete(node);
    node.remove();
}

function showPraise(x: number, y: number) {
    const message = praises[Math.floor(Math.random() * praises.length)];
    status.textContent = message;
    const oldest = visible.keys().next().value;
    if (oldest && visible.size >= (reduced.matches ? 1 : 6)) removePraise(oldest);

    const text = document.createElement('div');
    text.setAttribute('aria-hidden', 'true');
    text.className = 'praise';
    text.textContent = message;
    text.style.setProperty('--tap-x', `${x}px`);
    text.style.top = `${y - 60}px`;
    text.style.color = `hsl(${Math.random() * 360}, 80%, 65%)`;
    document.body.append(text);
    visible.set(text, window.setTimeout(() => removePraise(text), 1200));
}

avatar.addEventListener('click', event => {
    if (document.hidden) return;
    const now = performance.now();
    const elapsed = now - lastTap;
    lastTap = now;
    const burst = !reduced.matches && now - lastBurst >= 200;
    // 指针事件已有坐标。仅键盘激活和发射彩带时需要读取按钮位置。
    const rect = !event.detail || burst ? avatar.getBoundingClientRect() : undefined;
    const x = rect ? rect.left + rect.width / 2 : 0;
    const y = rect ? rect.top + rect.height / 2 : 0;
    showPraise(event.detail ? event.clientX : x, event.detail ? event.clientY : y);

    if (now - lastSound >= 45) {
        lastSound = now;
        sound.currentTime = 0;
        void sound.play().catch(() => { /* 音频不可用时仍保留文字反馈。 */ });
    }
    if (reduced.matches) return;
    if (now - lastBounce >= 80) {
        lastBounce = now;
        navigator.vibrate?.(30);
        bounce?.cancel();
        bounce = avatar.animate?.([
            { transform: 'scale(1)' },
            { transform: 'scale(1.25)', offset: 0.3 },
            { transform: 'scale(0.9)', offset: 0.6 },
            { transform: 'scale(1)' },
        ], 450);
    }

    if (!burst) return;
    lastBurst = now;
    void confetti({
        particleCount: elapsed > 650 ? 150 : 30,
        ticks: 100,
        spread: 70,
        origin: { x: x / innerWidth, y: y / innerHeight },
    });
});

function clearFeedback() {
    status.textContent = '';
    bounce?.cancel();
    if (Number.isFinite(lastBurst)) confetti.reset();
    visible.forEach((_, node) => removePraise(node));
    lastTap = lastBurst = lastSound = lastBounce = -Infinity;
}

function leave() {
    sound.pause();
    clearFeedback();
}

window.addEventListener('pagehide', leave);
document.addEventListener('visibilitychange', () => {
    if (document.hidden) leave();
});
reduced.addEventListener('change', clearFeedback);
