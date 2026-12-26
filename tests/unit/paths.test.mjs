import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkEntry, checkOutput } from '../artifact.mjs';
import { checkPaths, pages } from '../paths.mjs';

function fixture() {
    const files = new Map();
    for (const ext of ['css', 'js', 'jpg', 'mp3']) files.set('_astro/test.12345678.' + ext, 'test');
    for (const path of pages) {
        const links = path === 'index.html' ? pages.slice(1) : [''];
        files.set(path, links.map(link => `<a href="/app/${link}"></a>`).join('') +
            '<link href="/app/_astro/test.12345678.css"><script type="module" src="/app/_astro/test.12345678.js"></script>' +
            '<img src="/app/_astro/test.12345678.jpg"><audio src="/app/_astro/test.12345678.mp3"></audio>');
    }
    return files;
}

test('路径检查接受完整产物，拒绝错误前缀、大小写、资源缺失和本地文件', () => {
    checkPaths(fixture(), '/app/');
    for (const wrong of ['/apps/Breath/', '/app/apps/breath/']) {
        const files = fixture();
        files.set('index.html', files.get('index.html').replace('/app/apps/Breath/', wrong));
        assert.throws(() => checkPaths(files, '/app/'), /路径错误/);
    }
    const files = fixture();
    files.delete('_astro/test.12345678.mp3');
    assert.throws(() => checkPaths(files, '/app/'), /路径错误/);
    assert.throws(() => checkPaths(fixture().set('memory/local.md', ''), '/app/'), /意外产物/);
    assert.throws(() => checkPaths(fixture().set('_astro/test.12345678.js', 'import "./missing.js"'), '/app/'), /不存在/);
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
    assert.throws(() => checkOutput(root, '/app/'), /缺少页面/);
    writeFileSync(join(root, 'index.html'), '');
    assert.throws(() => checkOutput(root, '/app/'), /空文件/);
    writeFileSync(join(root, 'index.html'), 'test');
    mkdirSync(join(root, 'dist'));
    assert.throws(() => checkOutput(root, '/app/'), /意外目录/);
});
