// Shared helpers for acceptance specs. Write specs from case.json only; do not
// read or import the developer's tests or app source.
import { mkdir } from 'node:fs/promises'
import { expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

export const apiBase = process.env.ACCEPTANCE_API_URL ?? process.env.ACCEPTANCE_BASE_URL ?? 'http://127.0.0.1:4173'
export const mailpit = process.env.MAILPIT_URL ?? 'http://127.0.0.1:8025'
// Seed passwords come from the app README; export them before running, e.g. ACCEPTANCE_PASSWORD_REVIEWER.
export const passwordFor = role => process.env[`ACCEPTANCE_PASSWORD_${role.toUpperCase().replace(/\W/g, '_')}`] ?? process.env.ACCEPTANCE_PASSWORD

// Saves review/r2/screenshots/<scenario>-<project>-<step>.png and returns its path relative to the app.
export async function snap(page, testInfo, scenario, step) {
  await mkdir('../review/r2/screenshots', { recursive: true })
  const name = `review/r2/screenshots/${scenario}-${testInfo.project.name}-${step}.png`
  await page.screenshot({ path: `../${name}`, fullPage: true })
  return name
}

export async function expectNoSeriousAxe(page) {
  const { violations } = await new AxeBuilder({ page }).analyze()
  const serious = violations.filter(v => ['serious', 'critical'].includes(v.impact))
  expect(serious, JSON.stringify(serious.map(v => ({ id: v.id, help: v.help, nodes: v.nodes.map(n => n.target) })), null, 2)).toEqual([])
}

export async function expectNoHorizontalScroll(page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow, 'page scrolls horizontally').toBeLessThanOrEqual(1)
}

// Describes the deepest focused element, through shadow roots, for keyboard checks.
export async function focused(page) {
  return page.evaluate(() => {
    let el = document.activeElement
    while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement
    const host = el?.getRootNode?.() instanceof ShadowRoot ? el.getRootNode().host : null
    return { tag: el?.localName ?? null, host: host?.localName ?? null, label: el?.getAttribute?.('aria-label') ?? el?.textContent?.trim().slice(0, 60) ?? null }
  })
}

export async function mailbox() {
  const response = await fetch(`${mailpit}/api/v1/messages`)
  if (!response.ok) throw new Error(`Mailpit API returned ${response.status}`)
  return (await response.json()).messages ?? []
}

export async function clearMailbox() {
  await fetch(`${mailpit}/api/v1/messages`, { method: 'DELETE' })
}
