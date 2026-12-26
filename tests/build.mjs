import { execFileSync } from 'node:child_process';
import { checkOutput } from './artifact.mjs';

const builds = [['/', 'dist']];
if (!process.argv.includes('--root-only')) builds.push(['/app/', 'temp/quality/app']);

for (const [base, out] of builds) {
    execFileSync(process.execPath, [process.env.npm_execpath, 'run', 'build', '--', '--outDir', out], {
        stdio: 'inherit',
        env: { ...process.env, TOOLBOX_BASE: base },
    });
    checkOutput(out, base);
}
