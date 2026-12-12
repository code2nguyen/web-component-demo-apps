// Starter browser test config for a c2n benchmark trial. Extend it; keep the
// desktop and 375px mobile projects so every acceptance journey runs on both.
import { defineConfig, devices } from '@playwright/test'

const chromium = process.env.C2N_CHROMIUM_PATH ? { executablePath: process.env.C2N_CHROMIUM_PATH } : {}

export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'off', launchOptions: chromium },
  // serve:e2e in the root package.json must serve the whole app (backend and database included) on port 4173.
  webServer: { command: 'npm run serve:e2e', url: 'http://127.0.0.1:4173', reuseExistingServer: !process.env.CI, timeout: 180000 },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-375', use: { ...devices['Desktop Chrome'], viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true } }
  ]
})
