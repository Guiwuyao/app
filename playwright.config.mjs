import { defineConfig } from '@playwright/test';

export default defineConfig({
    testDir: './tests/browser',
    globalSetup: './tests/preview.mjs',
    forbidOnly: !!process.env.CI,
    workers: 1,
    reporter: 'list',
    projects: [
        { name: 'default', use: { channel: process.env.TOOLBOX_BROWSER || 'chrome' } },
    ],
    use: {
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
        actionTimeout: 5000,
    },
});
