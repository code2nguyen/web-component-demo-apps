import { auditOverflow } from './chaos.js'
import { chromium, expect } from '@playwright/test'
import {
  snap,
  auditHints,
  expectNoSeriousAxe,
  renderedComponents,
} from './helpers.js'
import fs from 'node:fs'
const browser = await chromium.launch({
  executablePath: process.env.C2N_CHROMIUM_PATH,
})
for (const width of [1280, 375]) {
  const baseURL = 'http://127.0.0.1:4173',
    p = await browser.newPage({
      baseURL,
      viewport: { width, height: 780 },
      hasTouch: width === 375,
    })
  p.setDefaultTimeout(7500)
  const info = { project: { name: width === 375 ? 'mobile-375' : 'desktop' } }
  const shot = async (label) => {
    await snap(p, info, 'verify', label)
    fs.appendFileSync(
      '../review/renders.jsonl',
      JSON.stringify({
        id: 'verify',
        label,
        width,
        tags: await renderedComponents(p),
        hints: await auditHints(p),
        overflow: await auditOverflow(p),
      }) + '\n',
    )
  }
  p.on('response', (r) => {
    if (r.status() >= 400) console.log(width, r.status(), r.url())
  })
  const btn = (name) => p.getByRole('button', { name }).first().click(),
    grid = () => p.getByRole('gridcell').nth(1).click()
  const attempt = async (s, fn) => {
    try {
      await fn()
      console.log(width, s, 'PASS')
    } catch (e) {
      console.log(width, s, e.message.slice(0, 500))
      await p.goto('/')
    }
  }
  await p.goto('/')
  await p.locator('c2-text-field input').fill('admin@example.test')
  await p
    .locator('c2-password-field input')
    .fill(process.env.ACCEPTANCE_PASSWORD)
  await p.locator('c2-form c2-button').click()
  await btn('Dismiss')
  await p.request.post('/api/flag', {
    headers: { origin: baseURL },
    data: { ids: [1, 2], flagged: false },
  })
  await btn('Refresh')
  await p.waitForTimeout(500)
  await attempt('navigation', async () => {
    await p.keyboard.press('Control+k')
    await p.locator('c2-command').waitFor()
    await shot('commands')
    await p.keyboard.type('chat')
    await p.keyboard.press('Enter')
    await p.locator('c2-chat-input').waitFor()
    await shot('chat')
    await btn(/^Loads$/)
  })
  await attempt('search', async () => {
    const q = p.locator('c2-search-field input')
    await q.fill('Hà Nội')
    await expect(p).toHaveURL(/q=H/)
    await expect(
      p.getByRole('gridcell').filter({ hasText: 'Hà Nội' }).first(),
    ).toBeVisible()
    await shot('hanoi')
    await p.locator('c2-search-field button:visible').first().click()
    await expect(q).toHaveValue('')
    await expect(p).toHaveURL(/q=&/)
    await p.locator('c2-table').waitFor()
    await p.goBack()
    await expect(q).toHaveValue('Hà Nội')
    await p.goForward()
    await expect(q).toHaveValue('')
    await p.locator('c2-table').waitFor()
    await p.waitForTimeout(500)
  })
  await attempt('selection', async () => {
    await p.getByRole('checkbox', { name: 'Select row' }).first().click()
    await shot('selected')
    await btn('Refresh')
    await p.waitForTimeout(600)
    await shot('refreshed')
    console.log(
      'Flag selected disabled',
      await p.getByRole('button', { name: 'Flag selected' }).isDisabled(),
    )
  })
  await attempt('drawer', async () => {
    await grid()
    await p.locator('c2-textarea textarea').fill('Independent entry')
    await shot('draft')
    await btn(/^Review$/)
    await btn('Discard')
    await p.getByText('Discard edits', { exact: true }).first().waitFor()
    await shot('confirm')
    await p.getByText('Discard edits', { exact: true }).first().click()
    await grid()
    const note = p.locator('c2-textarea textarea')
    await note.fill('Saved from independent check')
    await btn(/^Review$/)
    await btn('Save route')
    await p.locator('c2-textarea').waitFor({ state: 'detached' })
    await p.reload()
    await grid()
    await expect(note).toHaveValue('Saved from independent check')
    await p.reload()
  })
  await attempt('preferences', async () => {
    await btn(/^Account$/)
    await p.locator('c2-theme-select button').first().click()
    await p.locator('c2-save-bar[open]').waitFor({ state: 'attached' })
    await shot('dirty')
    await btn(/^Shifts$/)
    await p.waitForTimeout(600)
    await shot('leave')
    console.log(
      'Leave without warning',
      await p.locator('c2-week-planner').isVisible(),
    )
  })
  await attempt('activation', async () => {
    await btn(/^Admin$/)
    await p.locator('c2-json-form input').first().fill('Pier 3')
    await p.locator('c2-mask-input input').fill('9876')
    await p.locator('c2-key-value-editor input').first().fill('lane')
    await btn('Save integration')
    await p.waitForTimeout(500)
    await p.reload()
    await btn(/^Admin$/)
    await expect(p.locator('c2-json-form input').first()).toHaveValue('Pier 3')
    await shot('integration')
  })
  await p.close()
}
await browser.close()
