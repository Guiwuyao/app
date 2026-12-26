import { defineConfig } from '@playwright/test';
import config from './playwright.config.mjs';

export default defineConfig({
    ...config,
    projects: [
        { name: 'chromium', use: { browserName: 'chromium', channel: 'chromium' } },
        { name: 'firefox', use: { browserName: 'firefox' } },
        { name: 'webkit', use: { browserName: 'webkit' } },
    ],
});
