import { bindCopy } from '../../utils/clipboard';
import { requiredElement } from '../../utils/dom';

const text = requiredElement('hitokoto-text');
const author = requiredElement('hitokoto-author');
const source = requiredElement('hitokoto-link');
const refresh = requiredElement('refresh-btn');
const copy = requiredElement('copy-btn');
if (!(copy instanceof HTMLButtonElement)) throw new Error('缺少复制按钮');
const setCopyText = bindCopy(copy);
let pending: AbortController | undefined;
let lastQuote = '';
let lastTimestamp = 0;

function field(value: unknown) {
    return typeof value === 'string' ? value.trim() : '';
}

async function fetchQuote(signal: AbortSignal) {
    // 接口和 CDN 会按 URL 缓存 10 秒。同一毫秒内的补取也要使用不同地址。
    lastTimestamp = Math.max(Date.now(), lastTimestamp + 1);
    const response = await fetch(`https://api-hitokoto.wely.fun/api?t=${lastTimestamp}`, {
        signal,
        cache: 'no-store',
    });
    if (!response.ok) throw new Error(String(response.status));
    const data: Record<string, unknown> = await response.json();
    const quote = field(data.hitokoto);
    if (!quote) throw new Error('句子为空');
    return { data, quote };
}

async function loadQuote() {
    if (pending) return;
    const request = new AbortController();
    pending = request;
    const timeout = window.setTimeout(() => request.abort(), 10000);
    const slow = window.setTimeout(() => {
        if (pending === request) text.textContent = '连接较慢，仍在获取句子…';
    }, 2500);
    const restoreFocus = document.activeElement === refresh;
    refresh.setAttribute('disabled', '');
    setCopyText('');
    text.classList.remove('fade-in');
    author.classList.remove('fade-in');
    text.textContent = '正在连接宇宙电波...';
    author.textContent = '';
    source.style.display = 'none';
    source.removeAttribute('href');

    try {
        let result = await fetchQuote(request.signal);
        if (pending !== request) return;
        // 随机接口仍可能抽到上一句。补取一次，共用本轮的超时和离页取消信号。
        if (result.quote === lastQuote) result = await fetchQuote(request.signal);
        if (pending !== request) return;
        const { data, quote } = result;
        const repeated = quote === lastQuote;
        lastQuote = quote;
        const work = field(data.from);
        const uuid = field(data.uuid);
        const attribution = [field(data.from_who), work && `《${work}》`].filter(Boolean).join(' · ');
        text.textContent = quote;
        author.textContent = `—— ${attribution || '佚名'}${repeated ? '（未获取到新句子，请再试一次）' : ''}`;
        if (uuid) {
            source.setAttribute('href', `https://hitokoto.cn?uuid=${encodeURIComponent(uuid)}`);
            source.style.display = 'inline-flex';
        }
        setCopyText(quote);
        text.classList.add('fade-in');
        author.classList.add('fade-in');
    } catch {
        if (pending === request) {
            text.textContent = request.signal.aborted
                ? '请求超时，请点击刷新重试。'
                : '获取失败，请检查网络连接后点击刷新。';
        }
    } finally {
        clearTimeout(slow);
        clearTimeout(timeout);
        if (pending === request) {
            pending = undefined;
            refresh.removeAttribute('disabled');
            if (restoreFocus && document.activeElement === document.body) refresh.focus({ preventScroll: true });
        }
    }
}

refresh.addEventListener('click', loadQuote);
window.addEventListener('pagehide', () => {
    pending?.abort();
    pending = undefined;
});
window.addEventListener('pageshow', event => {
    if (event.persisted && refresh.hasAttribute('disabled')) void loadQuote();
});
void loadQuote();
