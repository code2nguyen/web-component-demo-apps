// Workflow tests for a c2n benchmark trial: one test per acceptance scenario,
// titled with its ID ("S3 reviewer rejects with a reason"). Keep the desktop
// and 375px projects so every journey runs on both.
import { defineConfig, devices } from '@playwright/test'

const chromium = process.env.C2N_CHROMIUM_PATH
  ? { executablePath: process.env.C2N_CHROMIUM_PATH }
  : {}

export default defineConfig({
  workers: 1,
  timeout: 45000,
  expect: { timeout: 10000 },
  testDir: './e2e',
  outputDir: './test-results',
  // The runner sets C2N_E2E_JSON to map each acceptance scenario to its tests; keep this reporter.
  reporter: process.env.C2N_E2E_JSON
    ? [['list'], ['json', { outputFile: process.env.C2N_E2E_JSON }]]
    : [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'off',
    launchOptions: chromium,
  },
  // serve:e2e in the root package.json must serve the whole app (backend and database included) on port 4173.
  webServer: {
    gracefulShutdown: { signal: 'SIGTERM', timeout: 8000 },
    command: 'npm run serve:e2e',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 180000,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    {
      name: 'mobile-375',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 375, height: 740 },
        hasTouch: true,
        isMobile: true,
      },
    },
  ],
})
