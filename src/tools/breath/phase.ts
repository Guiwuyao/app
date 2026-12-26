export const inhale = 4000;
export const holdEnd = inhale + 7000;
export const cycle = holdEnd + 8000;

export function phaseAt(elapsed: number) {
    // 每轮都从同一起点计算，后台或长任务结束后直接定位当前阶段。
    const offset = Math.max(0, elapsed) % cycle;
    const label = offset < inhale ? '吸气' : offset < holdEnd ? '屏息' : '呼气';
    const end = offset < inhale ? inhale : offset < holdEnd ? holdEnd : cycle;
    const ms = end - offset;
    return { offset, label, ms };
}
