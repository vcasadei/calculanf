import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests of the built site (`dist/`, with the official database copied by
 * `scripts/dados-no-site.ts`), served by `astro preview`.
 */
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  // The official engine (sql.js + the database) takes up to ~10 s to load when the whole suite runs
  // in parallel on one machine; 5 s, the default, made results look missing.
  expect: { timeout: 20_000 },
  retries: process.env.CI === undefined ? 0 : 1,
  reporter: process.env.CI === undefined ? 'list' : [['list'], ['html', { open: 'never' }]],
  use: { baseURL: 'http://127.0.0.1:4330', trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'celular', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'npx astro preview --host 127.0.0.1 --port 4330',
    url: 'http://127.0.0.1:4330/',
    reuseExistingServer: process.env.CI === undefined,
  },
});
