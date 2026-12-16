import { defineConfig, devices } from '@playwright/test';

/** Tests run against the built site (`npm run build` first), served by `astro preview`. */
// PW_PORT lets parallel worktrees each test their own dist.
const PORT = Number(process.env.PW_PORT ?? 4329);

export default defineConfig({
  testDir: 'tests',
  testMatch: /.*\.spec\.ts$/,
  fullyParallel: true,
  workers: '50%',
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'test-report' }]],
  outputDir: 'test-results',
  use: { baseURL: `http://localhost:${PORT}`, ...devices['Desktop Chrome'], deviceScaleFactor: 1 },
  projects: [
    { name: 'chromium', testIgnore: /motion-webkit/ },
    { name: 'webkit', use: { ...devices['Desktop Safari'], deviceScaleFactor: 1 }, testMatch: /(motion.*|a11y|keyboard|layout|form)\.spec\.ts$/ },
  ],
  webServer: { command: `node tests/serve.mjs ${PORT}`, url: `http://localhost:${PORT}/`, reuseExistingServer: !process.env.CI, timeout: 60_000 },
});
