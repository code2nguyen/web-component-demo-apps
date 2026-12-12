// Performance measurements for a c2n benchmark trial: run with `npm run test:perf`
// after `npm run seed:perf`. One worker, no retries, CPU throttling inside the tests.
import { defineConfig, devices } from '@playwright/test'

const chromium = process.env.C2N_CHROMIUM_PATH ? { executablePath: process.env.C2N_CHROMIUM_PATH } : {}

export default defineConfig({
  testDir: './perf',
  testMatch: /.*\.perf\.js/,
  outputDir: './test-results/perf',
  workers: 1,
  retries: 0,
  timeout: 300000,
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'off', launchOptions: chromium },
  webServer: { gracefulShutdown: { signal: 'SIGTERM', timeout: 8000 }, command: 'npm run serve:e2e', url: 'http://127.0.0.1:4173', reuseExistingServer: !process.env.CI, timeout: 180000 },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 768 } } },
    { name: 'mobile-375', use: { ...devices['Desktop Chrome'], viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true } }
  ]
})
