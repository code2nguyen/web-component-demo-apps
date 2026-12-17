// Workflow tests for a c2n benchmark trial: one test per acceptance scenario,
// titled with its ID ("S3 reviewer rejects with a reason"). Keep the desktop
// and 375px projects so every journey runs on both.
import { defineConfig, devices } from '@playwright/test'

const chromium = process.env.C2N_CHROMIUM_PATH ? { executablePath: process.env.C2N_CHROMIUM_PATH } : {}

export default defineConfig({
  testDir: './e2e',
  // Run in parallel: each test creates the records it changes (its own booking,
  // carrier or user, with a unique suffix) instead of consuming shared seed rows,
  // so workers never collide. Do not drop to one worker to hide shared state.
  // Use a fresh account per attempt, e.g. project.name + randomUUID().
  // For shared rooms reserve different windows per project and parallelIndex.
  // Delete reservations in teardown before a worker reuses its window.
  fullyParallel: true,
  workers: process.env.C2N_E2E_WORKERS ? Number(process.env.C2N_E2E_WORKERS) : '50%',
  outputDir: './test-results',
  // The runner sets C2N_E2E_JSON to map each acceptance scenario to its tests; keep this reporter.
  reporter: process.env.C2N_E2E_JSON ? [['list'], ['json', { outputFile: process.env.C2N_E2E_JSON }]] : [['list']],
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'off', launchOptions: chromium },
  // serve:e2e in the root package.json must serve the whole app (backend and database included) on port 4173.
  webServer: { command: 'npm run serve:e2e', url: 'http://127.0.0.1:4173', reuseExistingServer: !process.env.CI, timeout: 180000 },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-375', use: { ...devices['Desktop Chrome'], viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true } }
  ]
})
