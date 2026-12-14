import { defineConfig, devices } from '@playwright/test';

/** Tests run against the built site (`npm run build` first), served by `astro preview`. */
export default defineConfig({
  testDir: 'tests',
  testMatch: /.*\.spec\.ts$/,
  fullyParallel: true,
  workers: '50%',
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'test-report' }]],
  outputDir: 'test-results',
  use: { baseURL: 'http://localhost:4329', ...devices['Desktop Chrome'], deviceScaleFactor: 1 },
  projects: [
    { name: 'chromium', testIgnore: /motion-webkit/ },
    { name: 'webkit', use: { ...devices['Desktop Safari'], deviceScaleFactor: 1 }, testMatch: /motion.*\.spec\.ts$/ },
  ],
  webServer: { command: 'node tests/serve.mjs 4329', url: 'http://localhost:4329/', reuseExistingServer: !process.env.CI, timeout: 60_000 },
});
