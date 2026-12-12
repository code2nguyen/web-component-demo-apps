// Shared helpers for acceptance specs. Write specs from case.json only; do not
// read or import the developer's tests or app source.
import { mkdir } from 'node:fs/promises'
import { expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

export const apiBase = process.env.ACCEPTANCE_API_URL ?? process.env.ACCEPTANCE_BASE_URL ?? 'http://127.0.0.1:4173'
export const mailpit = process.env.MAILPIT_URL ?? 'http://127.0.0.1:8025'
// Seed passwords come from the app README; export them before running, e.g. ACCEPTANCE_PASSWORD_REVIEWER.
export const passwordFor = role => process.env[`ACCEPTANCE_PASSWORD_${role.toUpperCase().replace(/\W/g, '_')}`] ?? process.env.ACCEPTANCE_PASSWORD

// Saves review/screenshots/<scenario>-<project>-<step>.png and returns its path relative to the app.
export async function snap(page, testInfo, scenario, step) {
  await mkdir('../review/screenshots', { recursive: true })
  const name = `review/screenshots/${scenario}-${testInfo.project.name}-${step}.png`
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

// The c2n components rendered on the page, including inside shadow roots, for the
// component-coverage check: a declared component must render in a journey.
export async function renderedComponents(page) {
  return page.evaluate(() => {
    const found = new Set()
    const visit = root => {
      for (const el of root.querySelectorAll('*')) {
        if (el.localName.startsWith('c2-')) found.add(el.localName)
        if (el.shadowRoot) visit(el.shadowRoot)
      }
    }
    visit(document)
    return [...found].sort()
  })
}

// Icon-only controls (no visible text) that lack an accessible name or a hover and
// focus hint, for the experience-moments check (icon-labels). App shadow roots are
// searched; c2n's own internals are not, since the c2n element is the control.
export async function auditHints(page) {
  return page.evaluate(() => {
    const problems = []
    const hinted = el => (el.localName === 'c2-icon-button' && el.getAttribute('tooltip')?.trim())
      || el.querySelector(':scope > c2-tooltip')
      || (el.id && el.getRootNode().querySelector(`c2-tooltip[for="${CSS.escape(el.id)}"]`))
      || (el.nextElementSibling?.localName === 'c2-tooltip' && el.nextElementSibling.getAttribute('target-strategy') === 'previousElement')
    const visit = root => {
      for (const el of root.querySelectorAll('button, [role="button"], c2-button, c2-icon-button')) {
        if (el.closest('[hidden], [inert]') || !el.getClientRects().length) continue
        if (el.localName === 'button' && el.getRootNode().host?.localName.startsWith('c2-')) continue
        const text = [...el.childNodes].filter(n => n.nodeType === 3 || (n.nodeType === 1 && !['c2-tooltip', 'svg', 'c2-mat-icon', 'img'].includes(n.localName))).map(n => n.textContent).join('').trim()
        if (text) continue
        const name = el.getAttribute('aria-label')?.trim() || el.getAttribute('aria-labelledby')?.trim() || el.getAttribute('label')?.trim() || el.getAttribute('title')?.trim()
        if (!name || !hinted(el)) problems.push({ element: el.outerHTML.slice(0, 160), missing: [!name && 'accessible name', !hinted(el) && 'tooltip'].filter(Boolean) })
      }
      for (const host of root.querySelectorAll('*')) if (host.shadowRoot && !host.localName.startsWith('c2-')) visit(host.shadowRoot)
    }
    visit(document)
    return problems
  })
}
