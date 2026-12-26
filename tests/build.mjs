import { execFileSync } from 'node:child_process';
import { checkOutput } from './artifact.mjs';

const builds = [['/app/', 'dist']];
if (!process.argv.includes('--app-only')) builds.push(['/', 'temp/quality/root']);

for (const [base, out] of builds) {
    execFileSync(process.execPath, [process.env.npm_execpath, 'run', 'build', '--', '--outDir', out], {
        stdio: 'inherit',
        env: { ...process.env, TOOLBOX_BASE: base },
    });
    checkOutput(out, base);
}
