import { requiredElement } from './dom';

// 两个文字工具共用同一套反馈，内容切换后忽略之前的复制结果。
export function bindCopy(button: HTMLButtonElement) {
    const status = requiredElement('copy-status');
    const label = Array.from(button.childNodes);
    let text = '';
    let revision = 0;
    let timeout: number | undefined;

    function reset() {
        revision++;
        clearTimeout(timeout);
        button.replaceChildren(...label);
        status.textContent = '';
    }

    button.addEventListener('click', async () => {
        if (!text) return;
        reset();
        const request = revision;
        let copied = false;
        try {
            await navigator.clipboard.writeText(text);
            copied = true;
        } catch {
            // 权限不足或接口不可用时，反馈仍需以文字呈现。
        }
        if (request !== revision) return;
        const feedback = copied ? '已复制' : '复制失败';
        button.textContent = (copied ? '✅ ' : '❌ ') + feedback;
        status.textContent = feedback;
        timeout = window.setTimeout(reset, 2000);
    });
    window.addEventListener('pagehide', reset);

    return (value: string) => {
        reset();
        text = value;
        button.disabled = !value;
    };
}
