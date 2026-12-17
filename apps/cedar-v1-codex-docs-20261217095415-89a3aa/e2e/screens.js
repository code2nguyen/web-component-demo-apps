// Screenshot of every screen: a trial output beside REPORT.md. Each call saves
// screenshots/<screen-id>-<project>.png (desktop and mobile-375); the runner
// builds SCREENS.md from them and validation fails while a screen is missing.
import { mkdir } from 'node:fs/promises'

export async function captureScreen(page, testInfo, id) {
  await mkdir('screenshots', { recursive: true })
  // Let fonts, images and c2n components settle so the picture shows the finished screen.
  await page.evaluate(() => document.fonts.ready)
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.screenshot({ path: `screenshots/${id}-${testInfo.project.name}.png`, fullPage: true, animations: 'disabled' })
}
