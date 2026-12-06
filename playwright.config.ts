import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests against the exported web app and a local Supabase stack
 * (`npm run db:start && npm run db:reset`). Tests share the seeded database,
 * so they run serially.
 */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:8081',
    ...devices['iPhone 13'],
    browserName: 'chromium',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npx serve --single --listen 8081 dist',
    url: 'http://localhost:8081',
    reuseExistingServer: !process.env.CI,
  },
});
