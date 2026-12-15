// Data variance: every declared data trait on screen, with auditOverflow, at both widths.
import { expect, test } from '@playwright/test'
import { snap } from './helpers.js'
import { auditOverflow, watchErrors } from './chaos.js'
import { signIn, apiJson, deepText, note, flowGraph } from './app.js'

const IGN = { ignore: ['.visually-hidden', '[id^="relations-"]', '[hidden]'] }
const bad = /undefined|NaN|Invalid Date|\[object Object\]/

test('DV seeded messy data renders without overflow, injection or broken formatting', async ({ page }, testInfo) => {
  test.setTimeout(180000)
  const errors = watchErrors(page)
  let alerted = false
  page.on('dialog', d => { alerted = true; d.dismiss() })
  await signIn(page, 'reviewer')
  const all = (await apiJson(page, '/api/applications')).rows
  const findings = {}

  // Queue at full data: overflow audit and literal text.
  await page.goto('/queue')
  await expect(page.getByTestId('row-total')).toBeVisible()
  findings.queueOverflow = await auditOverflow(page, IGN)
  await snap(page, testInfo, 'DV', '01-queue')
  const qText = await deepText(page, 'c2-group-table')
  expect(qText).not.toMatch(bad)

  // unicode + near-duplicates: accent/case-insensitive search.
  for (const term of ['nguyen', 'eglise', 'EGLISE', 'hauptstrasse', 'hauptstraße', '東京']) {
    const r = (await apiJson(page, `/api/applications?q=${encodeURIComponent(term)}`)).rows
    findings[`search:${term}`] = r.length
  }
  expect(findings['search:nguyen']).toBeGreaterThan(0)
  expect(findings['search:eglise']).toBe(findings['search:EGLISE'])
  const eg = (await apiJson(page, '/api/applications?q=eglise')).rows.map(r => r.address_text + ' | ' + r.applicant_name)
  findings.egliseMatches = eg.slice(0, 8)
  await page.locator('c2-search-field input').fill('nguyen')
  await expect.poll(async () => (await page.getByTestId('row-total').innerText())).toBe(`${findings['search:nguyen']} applications`)
  await snap(page, testInfo, 'DV', '02-search-nguyen')

  // markup-like: literal text, no script execution, no injected elements.
  const markup = all.find(r => /<script|<b>/.test(`${r.applicant_name} ${r.address_text}`)) ?? null
  const markupApp = (await Promise.all(all.slice(0, 400).map(async r => r))).find(r => r)
  const withMarkupDesc = []
  for (const r of all) { if (withMarkupDesc.length) break; const d = await apiJson(page, `/api/applications/${r.id}`); if (/<script|<b>/.test(d.description ?? '')) withMarkupDesc.push(d) }
  findings.markupApplication = withMarkupDesc[0]?.reference ?? null
  if (withMarkupDesc[0]) {
    await page.goto(`/queue?open=${withMarkupDesc[0].id}`)
    await expect(page.locator('#drawer-host c2-sheet')).toBeVisible()
    await page.waitForTimeout(800)
    const t = (await deepText(page, '#drawer-host c2-sheet')) ?? ''
    findings.markupShownLiterally = /<script>alert\(1\)<\/script>|<b>/.test(t)
    findings.injectedElements = await page.evaluate(() => { const v = r => { let n = 0; for (const el of r.querySelectorAll('*')) { if (el.localName === 'script' && /alert/.test(el.textContent)) n++; if (el.shadowRoot) n += v(el.shadowRoot) } return n }; return v(document) })
    await snap(page, testInfo, 'DV', '03-markup-drawer')
    expect(findings.markupShownLiterally).toBe(true)
    expect(findings.injectedElements).toBe(0)
    findings.drawerOverflowMarkup = await auditOverflow(page, { ...IGN, root: '#drawer-host' })
  }
  void markup; void markupApp

  // rtl: Arabic/Hebrew applicants in the drawer with dir=auto.
  const rtl = all.find(r => /[֐-ۿ]/.test(r.applicant_name ?? ''))
  findings.rtlApplicant = rtl?.applicant_name ?? null
  expect(rtl, 'seeded RTL applicant').toBeTruthy()
  await page.goto(`/queue?q=${encodeURIComponent(rtl.reference)}`)
  await expect(page.locator(`c2-group-table [data-row-key="${rtl.id}"]`)).toBeVisible()
  findings.rtlCellDir = await page.locator(`c2-group-table [data-row-key="${rtl.id}"] [part~="cell-applicant_name"] span`).first().getAttribute('dir')
  await snap(page, testInfo, 'DV', '04-rtl-row')

  // missing-optional: drawer of an application without email/phone/value/assignee.
  let sparse = null
  for (const r of all.filter(r => r.project_value_cents === null).slice(0, 40)) { const d = await apiJson(page, `/api/applications/${r.id}`); if (!d.applicant_email && !d.applicant_phone) { sparse = d; break } }
  findings.sparse = sparse?.reference ?? null
  expect(sparse, 'seeded application with missing optional fields').toBeTruthy()
  await page.goto(`/queue?open=${sparse.id}`)
  await expect(page.locator('#drawer-host c2-sheet')).toBeVisible()
  await expect.poll(async () => ((await deepText(page, '#drawer-host c2-sheet')) ?? '')).toMatch(/Not given/)
  expect(await page.locator('#drawer-host').innerText()).not.toMatch(bad)
  await snap(page, testInfo, 'DV', '05-missing-optional')

  // extreme-numbers: largest and smallest declared values in queue and drawer.
  const vals = all.filter(r => r.project_value_cents !== null).sort((a, b) => Number(a.project_value_cents) - Number(b.project_value_cents))
  findings.minValue = vals[0]?.project_value_cents; findings.maxValue = vals.at(-1)?.project_value_cents
  await page.goto(`/queue?q=${encodeURIComponent(vals.at(-1).reference)}`)
  await expect(page.locator(`c2-group-table [data-row-key="${vals.at(-1).id}"]`)).toBeVisible()
  findings.extremeQueueOverflow = await auditOverflow(page, IGN)
  await snap(page, testInfo, 'DV', '06-extreme-value')

  // date-edges: due-date sort places 29 Feb 2028 and year boundaries correctly (checked through the data the table holds).
  await page.goto('/queue')
  await expect(page.getByTestId('row-total')).toBeVisible()
  await page.locator('c2-group-table [role="columnheader"][data-field="due_at"]').click()
  await expect(page.locator('c2-group-table [role="columnheader"][data-field="due_at"]')).toHaveAttribute('aria-sort', 'ascending')
  const order = await page.locator('c2-group-table').evaluate(t => { const v = t.shadowRoot.querySelectorAll('[data-row-key]'); return [...v].map(r => r.getAttribute('data-row-key')) })
  const byId = new Map(all.map(r => [String(r.id), r]))
  const seq = order.map(k => byId.get(k)).filter(r => r?.due_at)
  findings.dueSortedVisible = seq.every((r, i) => i === 0 || r.step_label !== seq[i - 1].step_label || Date.parse(seq[i - 1].due_at) <= Date.parse(r.due_at))
  findings.leapDue = all.filter(r => /^2028-02-29/.test(r.due_at ?? '')).length
  expect(findings.dueSortedVisible).toBe(true)

  // long-text: longest step names on the diagram (designer view is S1/E10); long permit type in chips and drawer title.
  const longType = (await apiJson(page, '/api/permit-types')).reduce((a, b) => b.name.length > a.name.length ? b : a)
  await page.goto(`/queue?type=${longType.id}`)
  await expect(page.locator('c2-chip').first()).toBeVisible()
  findings.longTypeChipOverflow = await auditOverflow(page, { ...IGN, root: 'c2-chip-group' })
  await snap(page, testInfo, 'DV', '07-long-type-chip')
  await page.goto(`/routing/${longType.id}`)
  await expect(page.locator('h1').first()).toBeVisible()
  findings.longTypeHeaderOverflow = await auditOverflow(page, IGN)
  await snap(page, testInfo, 'DV', '08-long-type-routing')
  const g6 = await flowGraph(page, longType.id)
  findings.longestStep = Math.max(0, ...g6.nodes.map(n => n.label.length))

  // large-option-lists: 350 districts and 620 teams through type-ahead; 40 permit types in the filter select.
  await page.goto('/queue')
  await page.locator('c2-select[data-testid="type-filter"]').click()
  await page.waitForTimeout(400)
  findings.typeOptions = await page.locator('c2-select[data-testid="type-filter"] c2-list-item').count()
  await page.screenshot({ path: `../review/screenshots/DV-${testInfo.project.name}-09-type-select.png` })
  findings.typeSelectOverflow = await auditOverflow(page, IGN)
  await page.keyboard.press('Escape')
  expect(findings.typeOptions).toBeGreaterThanOrEqual(40)

  // skewed-distribution: group sizes.
  const sizes = {}
  for (const r of all) sizes[r.step_label] = (sizes[r.step_label] ?? 0) + 1
  findings.groupSizes = sizes

  // Inbox with RTL/markup entries (reviewer).
  await page.getByTestId('inbox-trigger').click()
  await expect(page.locator('c2-notification-center')).toBeVisible()
  findings.inboxOverflow = await auditOverflow(page, { ...IGN, root: 'c2-overlay#inbox-overlay' })
  await snap(page, testInfo, 'DV', '10-inbox')
  await page.keyboard.press('Escape')

  await note(testInfo, { step: 'DV findings', findings })
  expect(alerted, 'no script ran from data').toBe(false)
  const overflowLists = ['queueOverflow', 'extremeQueueOverflow', 'longTypeChipOverflow', 'longTypeHeaderOverflow', 'typeSelectOverflow', 'inboxOverflow', 'drawerOverflowMarkup']
  const problems = overflowLists.flatMap(k => (findings[k] ?? []).map(p => ({ where: k, ...p })))
  expect.soft(problems, 'overflow / clipping without a way to read the value').toEqual([])
  await errors.expectNone()
})
