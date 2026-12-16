import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['html', { open: 'never' }], ['list']],

  timeout: 30000,
  expect: {
    timeout: 10000,
  },

  use: {
    baseURL: process.env.APP_URL || 'http://localhost:4101',
    // Reduced motion: no smooth scrolling under clicks, so actionability checks see a page at rest.
    reducedMotion: 'reduce',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  webServer: {
    // Reuses an app already running on port 4101; otherwise starts one, which reads the NEXT_PUBLIC_*
    // variables from .env.local or the shell (local values in the Local Development guide)
    command: 'pnpm dev --port 4101',
    port: 4101,
    reuseExistingServer: true,
    timeout: 120000,
  },
});
