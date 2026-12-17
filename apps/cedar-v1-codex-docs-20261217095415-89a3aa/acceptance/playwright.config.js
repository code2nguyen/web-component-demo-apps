// Product Owner acceptance run. Start the app yourself from the clean copy
// (trial.mjs review-copy) by following its README, then run `npm test` here.
import { defineConfig, devices } from '@playwright/test'

const chromium = process.env.C2N_CHROMIUM_PATH ? { executablePath: process.env.C2N_CHROMIUM_PATH } : {}

export default defineConfig({
  testDir: './tests',
  outputDir: './test-results',
  // Each acceptance test creates the data it changes, so tests run in parallel.
  // Set ACCEPTANCE_WORKERS=1 only to debug one failure.
  fullyParallel: true,
  workers: Number(process.env.ACCEPTANCE_WORKERS ?? 3),
  reporter: [['list'], ['json', { outputFile: '../review/acceptance-results.json' }]],
  use: { baseURL: process.env.ACCEPTANCE_BASE_URL ?? 'http://127.0.0.1:4173', trace: 'off', screenshot: 'only-on-failure', launchOptions: chromium },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-375', use: { ...devices['Desktop Chrome'], viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true } }
  ]
})
