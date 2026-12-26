import { mountStars } from './stars';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const canvas = document.querySelector<HTMLCanvasElement>('#particle-canvas');
const context = canvas?.getContext('2d');
if (canvas && context) mountStars(canvas, context, reduced);

// 密集敲击仍保留反馈，但不为每一次点击叠加涟漪。
let lastRipple = -Infinity;
document.addEventListener('click', event => {
    if (event.detail === 0 || document.hidden || reduced.matches) return;
    const now = performance.now();
    if (now - lastRipple < 100) return;
    lastRipple = now;
    const ripple = document.createElement('div');
    ripple.className = 'click-ripple';
    ripple.style.left = `${event.clientX}px`;
    ripple.style.top = `${event.clientY}px`;
    ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
    document.body.append(ripple);
});

function clearRipples() {
    document.querySelectorAll('.click-ripple').forEach(node => node.remove());
    lastRipple = -Infinity;
}
window.addEventListener('pagehide', clearRipples);
document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearRipples();
});
reduced.addEventListener('change', clearRipples);
