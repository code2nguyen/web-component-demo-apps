// Component coverage and icon-label hints across every screen (renderedComponents + auditHints).
import { expect, test } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
import { renderedComponents, auditHints, snap } from './helpers.js'
import { signIn, apiJson, note, isMobile } from './app.js'

test('CV every declared component renders in a journey; no unnamed icon-only controls', async ({ page, browser }, testInfo) => {
  test.setTimeout(180000)
  const kase = JSON.parse(await readFile('../case.json', 'utf8'))
  const declared = new Set([...kase.ui.components.map(c => c.tag), ...kase.ui.surfaces.flatMap(s => s.components), ...kase.ui.experience.flatMap(e => e.components)])
  const seen = {}
  const hints = {}
  const visit = async (p, name, prep) => {
    if (prep) await prep(p)
    await p.waitForTimeout(1200)
    for (const t of await renderedComponents(p)) (seen[t] ??= []).push(name)
    const h = await auditHints(p)
    if (h.length) hints[name] = h
  }
  await signIn(page, 'reviewer')
  const app = (await apiJson(page, '/api/applications')).rows.find(r => r.step_label === 'Zoning review')
  await page.goto('/queue'); await visit(page, 'queue')
  await page.locator(`c2-group-table [data-row-key]`).first().locator('c2-checkbox').click(); await visit(page, 'queue-selected')
  await page.goto(`/queue?open=${app.id}`); await visit(page, 'drawer')
  for (const tab of ['Documents', 'Handbook', 'Activity']) { await page.locator('#drawer-host c2-tab', { hasText: tab }).click(); await visit(page, `drawer-${tab}`) }
  await page.locator('#drawer-host').getByTestId('route-action').filter({ hasText: /refus/i }).first().click().catch(() => {})
  await visit(page, 'refusal-dialog'); await page.keyboard.press('Escape')
  await page.goto('/applications/new'); await visit(page, 'new-application')
  await page.locator('c2-text-field[name="applicantName"] input').fill('x'); await visit(page, 'new-application-dirty')
  await page.goto('/insights'); await visit(page, 'insights')
  await page.getByTestId('period-trigger').click(); await visit(page, 'insights-period')
  await page.goto('/settings'); await visit(page, 'settings')
  await page.goto('/account'); await visit(page, 'account')
  await page.getByRole('button', { name: 'Save name' }).click(); await page.waitForTimeout(300); await visit(page, 'account-toast')
  await page.goto('/queue?overdue=1'); await visit(page, 'queue-filtered')
  await page.goto('/routing/1'); await visit(page, 'routing-read')
  await page.goto('/handbook/1'); await visit(page, 'handbook-read')
  await page.getByTestId('inbox-trigger').click(); await visit(page, 'inbox')
  await page.goto('/routing/1/edit'); await visit(page, 'reviewer-edit-forbidden')
  const d = await browser.newContext({ baseURL: testInfo.project.use.baseURL, viewport: page.viewportSize(), hasTouch: isMobile(testInfo), isMobile: isMobile(testInfo) })
  const dp = await d.newPage()
  await signIn(dp, 'designer')
  await dp.goto('/routing'); await visit(dp, 'routing-list')
  await dp.goto('/routing/1/edit'); await visit(dp, 'routing-edit')
  await dp.locator('c2-flow [data-node-id="notice"]').click({ force: true }); await visit(dp, 'inspector')
  await dp.goto('/handbook/1/edit'); await visit(dp, 'handbook-edit')
  await dp.goto('/handbook'); await visit(dp, 'handbook-list')
  await dp.goto('/permit-types/2/settings'); await visit(dp, 'permit-type-settings')
  await dp.locator('c2-icon-button[data-testid="remove-doc"]').first().click(); await visit(dp, 'popconfirm'); await dp.keyboard.press('Escape')
  await d.close()
  const anon = await browser.newContext({ baseURL: testInfo.project.use.baseURL })
  const ap = await anon.newPage(); await ap.goto('/sign-in'); await visit(ap, 'sign-in'); await anon.close()
  const missing = [...declared].filter(t => !seen[t]).sort()
  const rows = [...declared].sort().map(t => `| ${t} | ${seen[t] ? [...new Set(seen[t])].slice(0, 4).join(', ') : '**not rendered**'} |`)
  await writeFile(`../review/rendered-components-${testInfo.project.name}.md`, `| component | screens where rendered |\n| --- | --- |\n${rows.join('\n')}\n\nAll c2n tags rendered: ${Object.keys(seen).sort().join(', ')}\n`)
  await note(testInfo, { step: 'coverage', missing, hints })
  expect.soft(missing, 'declared components not rendered').toEqual([])
  expect.soft(hints, 'icon-only controls without a name or tooltip').toEqual({})
})
