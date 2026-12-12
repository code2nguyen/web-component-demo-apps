// Starter browser test config for a c2n benchmark trial. Extend it; keep the
// desktop and 375px mobile projects so every acceptance journey runs on both.
import { defineConfig, devices } from '@playwright/test'

const chromium = process.env.C2N_CHROMIUM_PATH ? { executablePath: process.env.C2N_CHROMIUM_PATH } : {}

export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'off', launchOptions: chromium },
  // If the app has its own backend, start it here as a second webServer entry.
  webServer: { command: 'npm run build && npm run preview -- --host 127.0.0.1', url: 'http://127.0.0.1:4173', reuseExistingServer: !process.env.CI, timeout: 120000 },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-375', use: { ...devices['Desktop Chrome'], viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true } }
  ]
})
