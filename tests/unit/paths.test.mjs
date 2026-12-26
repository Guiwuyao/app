import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkEntry, checkOutput } from '../artifact.mjs';
import { checkPaths, pages } from '../paths.mjs';

function fixture(base = '/') {
    const files = new Map();
    if (base === '/') {
        files.set('_headers', '/*\n  X-Content-Type-Options: nosniff\n\n/_astro/*\n  Cache-Control: public, max-age=31536000, immutable\n');
    }
    for (const ext of ['css', 'js', 'jpg', 'mp3']) files.set('_astro/test.12345678.' + ext, 'test');
    for (const path of pages) {
        const links = path === 'index.html' ? pages.slice(1) : [''];
        files.set(path, links.map(link => `<a href="${base}${link}"></a>`).join('') +
            `<link href="${base}_astro/test.12345678.css"><script type="module" src="${base}_astro/test.12345678.js"></script>` +
            `<img src="${base}_astro/test.12345678.jpg"><audio src="${base}_astro/test.12345678.mp3"></audio>`);
    }
    return files;
}

test('路径检查接受完整产物，拒绝错误前缀、大小写、资源缺失和本地文件', () => {
    checkPaths(fixture('/'), '/');
    for (const wrong of ['/app/apps/Breath/', '/apps/breath/']) {
        const files = fixture('/');
        files.set('index.html', files.get('index.html').replace('/apps/Breath/', wrong));
        assert.throws(() => checkPaths(files, '/'), /路径错误/);
    }
    const missingAudio = fixture('/');
    missingAudio.delete('_astro/test.12345678.mp3');
    assert.throws(() => checkPaths(missingAudio, '/'), /路径错误/);
    const missingHeaders = fixture('/');
    missingHeaders.delete('_headers');
    assert.throws(() => checkPaths(missingHeaders, '/'), /_headers/);
    assert.throws(() => checkPaths(fixture('/').set('memory/local.md', ''), '/'), /意外产物/);
    assert.throws(() => checkPaths(fixture('/').set('_astro/test.12345678.js', 'import "./missing.js"'), '/'), /不存在/);

    checkPaths(fixture('/app/'), '/app/');
    for (const wrong of ['/apps/Breath/', '/app/apps/breath/']) {
        const files = fixture('/app/');
        files.set('index.html', files.get('index.html').replace('/app/apps/Breath/', wrong));
        assert.throws(() => checkPaths(files, '/app/'), /路径错误/);
    }
});

test('打包前拒绝符号链接、硬链接和特殊文件', () => {
    const file = { isSymbolicLink: () => false, isDirectory: () => false, isFile: () => true, nlink: 1, size: 1 };
    assert.throws(() => checkEntry('link', { ...file, isSymbolicLink: () => true }), /符号链接/);
    assert.throws(() => checkEntry('copy', { ...file, nlink: 2 }), /硬链接/);
    assert.throws(() => checkEntry('fifo', { ...file, isFile: () => false }), /特殊文件/);
});

test('打包前拒绝缺页、意外目录和空文件', t => {
    const root = mkdtempSync(join(tmpdir(), 'toolbox-artifact-'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    assert.throws(() => checkOutput(root, '/'), /缺少页面/);
    writeFileSync(join(root, 'index.html'), '');
    assert.throws(() => checkOutput(root, '/'), /空文件/);
    writeFileSync(join(root, 'index.html'), 'test');
    mkdirSync(join(root, 'dist'));
    assert.throws(() => checkOutput(root, '/'), /意外目录/);
});
