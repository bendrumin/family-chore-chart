import { defineConfig } from '@playwright/test'

// Read-only against a running web app. No account setup, recording teardown or demo database.
export default defineConfig({
  testDir: './e2e/ui',
  workers: 1,
  forbidOnly: !!process.env.CI,
  timeout: 60_000,
  reporter: 'list',
  outputDir: 'test-results/ui',
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000',
    channel: 'chrome',
    contextOptions: { reducedMotion: 'reduce' },
    locale: 'en-US',
    serviceWorkers: 'block',
    screenshot: 'only-on-failure',
  },
})
