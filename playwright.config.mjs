import { defineConfig } from '@playwright/test';

const port = Number(process.env.DIST_PORT ?? 4173);
const baseURL = `http://127.0.0.1:${port}/room-to-request/`;

export default defineConfig({
  testDir: './tests',
  testMatch: '*.spec.mjs',
  reporter: 'list',
  workers: 1,
  use: {
    baseURL,
    browserName: 'chromium',
    viewport: { width: 1440, height: 900 },
    launchOptions: { executablePath: process.env.CHROMIUM_EXECUTABLE },
  },
  webServer: {
    command: 'node tests/serve-dist.mjs',
    url: baseURL,
    reuseExistingServer: false,
  },
});
