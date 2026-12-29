import { defineConfig } from '@playwright/test'
import recording from './playwright.config'

// Reuse the existing test account configuration without video, saved sessions or teardown.
export default defineConfig({
  testDir: './e2e',
  testMatch: /account-smoke\.spec\.ts$/,
  workers: 1,
  reporter: 'list',
  preserveOutput: 'never',
  outputDir: 'test-results/accounts',
  use: { baseURL: recording.use?.baseURL, channel: 'chrome', screenshot: 'off', video: 'off', trace: 'off' },
})
