import assert from 'node:assert/strict';
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkPaths, pages } from './paths.mjs';

export function checkEntry(path, stat) {
    assert.ok(!stat.isSymbolicLink(), `拒绝符号链接 ${path}`);
    if (!stat.isDirectory()) {
        assert.ok(stat.isFile() && stat.nlink === 1 && stat.size > 0, `拒绝硬链接、空文件或特殊文件 ${path}`);
    }
}

// 逐层检查后才进入目录。打包工具可能跟随链接，不能只检查文件名。
export function checkOutput(out, base) {
    const files = new Map();
    function visit(relative) {
        const path = join(out, relative);
        const stat = lstatSync(path);
        checkEntry(path, stat);
        if (stat.isDirectory()) {
            assert.ok(!relative || relative === '_astro' ||
                pages.some(page => page.startsWith(relative + '/')), `意外目录 ${path}`);
            for (const name of readdirSync(path)) visit(relative ? relative + '/' + name : name);
            return;
        }
        files.set(relative, /\.(html|css|js)$/.test(path) || relative === '_headers' ? readFileSync(path, 'utf8') : null);
    }
    visit('');
    checkPaths(files, base);
    console.log(`${base} 已核对 ${pages.length} 页和 ${files.size - pages.length} 项资源`);
}

if (import.meta.main) checkOutput('dist', '/');
