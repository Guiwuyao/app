import assert from 'node:assert/strict';
import { tools } from '../src/data/tools.ts';

export const pages = ['index.html', ...tools.map(tool => tool.path)];

export function checkPaths(files, base) {
    for (const [path, content] of files) {
        assert.ok(path === '_headers' || pages.includes(path) || /^_astro\/[^/]+\.[\w-]{8,}\.(css|js|jpg|mp3)$/.test(path),
            `意外产物 ${path}`);
        const url = new URL(base + path, 'http://localhost');
        function check(ref) {
            if (/^(https:|data:|#)/.test(ref)) return;
            const resolved = new URL(ref, url);
            assert.ok(resolved.origin === url.origin && resolved.pathname.startsWith(base),
                `${path} 越过部署前缀 ${ref}`);
            const target = resolved.pathname.slice(base.length);
            assert.ok(files.has(target === '' ? 'index.html' : target), `${path} 引用不存在 ${ref}`);
        }
        if (/\.(js|html)$/.test(path)) {
            for (const [, ref] of content.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)["']([^"']+)["']/g)) check(ref);
        }
        if (/\.(css|html)$/.test(path)) {
            for (const [, ref] of content.matchAll(/\burl\(\s*["']?([^"')\s]+)/g)) check(ref);
        }
    }

    for (const path of pages) {
        const html = files.get(path);
        assert.ok(html, `缺少页面 ${path}`);
        const refs = [...html.matchAll(/\s(?:href|src)=["']([^"']+)["']/g)].map(match => match[1]);
        for (const ref of refs) {
            if (/^(https:|data:|#)/.test(ref)) continue;
            assert.ok(ref.startsWith(base) && files.has(ref === base ? 'index.html' : ref.slice(base.length)),
                `${path} 路径错误 ${ref}`);
        }
        const links = path === 'index.html' ? tools.map(tool => base + tool.path) : [base];
        for (const link of links) assert.ok(refs.includes(link), `${path} 缺少链接 ${link}`);
        const modules = [...html.matchAll(/<script\b([^>]*type="module"[^>]*)>([\s\S]*?)<\/script>/g)];
        assert.ok(modules.some(([, attrs, body]) => body.trim() ||
            (attrs.includes(`src="${base}_astro/`) && attrs.includes('.js"'))), `${path} 缺少模块脚本`);
        const required = ['css'];
        if (path === 'apps/Muyu/index.html') required.push('jpg', 'mp3');
        for (const ext of required) {
            assert.ok(refs.some(ref => ref.startsWith(base + '_astro/') && ref.endsWith('.' + ext)),
                `${path} 缺少本地 ${ext}`);
        }
    }

    if (base === '/') {
        const headers = files.get('_headers');
        assert.ok(headers && headers.includes('/_astro/*') && headers.includes('immutable'),
            '缺少 Cloudflare 静态资源缓存规则 _headers');
    }
}
