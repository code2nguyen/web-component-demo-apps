// Data variance: every trait of case.data.traits checked on screen, at desktop and 375px.
import { test, expect } from '@playwright/test'
import { snap } from './helpers.js'
import { auditOverflow } from './chaos.js'
import { signIn, api, settle, deepText, writeJson } from './support.js'

// Round 2: references change with every seed, so find each trait record by its content.
let cache = null
const allBookings = async page => {
  if (cache) return cache
  const rows = []
  for (let p = 1, pages = 1; p <= pages; p++) { const b = (await api(page, 'GET', `/bookings?pageSize=100&page=${p}`)).body; rows.push(...b.rows); pages = Math.ceil(b.total / 100) }
  return (cache = rows)
}
const traitPicks = {
  'BK-348374': r => /<script>alert\(1\)<\/script>/.test(r.description ?? ''),
  'BK-805343': r => r.weightKg === 1250000.555,
  'BK-940855': r => r.weightKg === 0 && /Collecting empties/.test(r.description ?? ''),
  'BK-554643': r => /repeated hour/.test(r.description ?? ''),
  'BK-390001': r => /across the clock change/.test(r.description ?? ''),
  'BK-369699': r => /New Year stock return/.test(r.description ?? ''),
  'BK-988651': r => /120 order lines/.test(r.description ?? ''),
  'BK-885937': r => /Jumbo DC Breda, 26 pallets/.test(r.description ?? '') && /De Graaf Koeltransport B\.V\.$/.test(r.carrierName) && Date.parse(r.startAt) > Date.now(),
  'BK-474899': r => /^PO-2026-NRW-VENLO/.test(r.po ?? '')
}
const byRef = async (page, ref) => {
  const rows = await allBookings(page)
  if (ref === 'BK-463236') {
    for (const r of rows.filter(r => r.status === 'confirmed' && r.loadType === 'chilled' && /^De Graaf Koeltransport B\.V\.$/.test(r.carrierName))) {
      const d = (await api(page, 'GET', `/bookings/${r.id}`)).body
      if (d.attributes?.length === 60) return r
    }
  }
  return rows.find(traitPicks[ref])
}
const realOverflow = list => list.filter(x => !/visually-hidden|sr-only/.test(x.element) && !/Press Space to pick up|Format: _/.test(x.text))

test('data traits on screen', async ({ page }, testInfo) => {
  test.setTimeout(300000)
  const log = {}
  const dialogs = []
  page.on('dialog', d => { if (d.type() === 'beforeunload') return d.accept(); dialogs.push(d.message()); d.dismiss() })
  await signIn(page, 'ingrid')
  // markup-like
  const mk = await byRef(page, 'BK-348374')
  await page.goto(`/bookings?q=${mk.ref}`); await settle(page)
  const gridText = await deepText(page)
  await page.goto(`/bookings/${mk.id}`); await settle(page)
  const detailText = await deepText(page)
  log.markup = { grid: gridText.includes('<script>alert(1)</script>'), detail: detailText.includes('<script>alert(1)</script>') && detailText.includes('<b>Frozen peas</b>'), dialogs: [...dialogs], injectedB: await page.locator('main b, main script').filter({ hasText: /Frozen peas|alert/ }).count() }
  await snap(page, testInfo, 'traits', 'markup-detail')
  await page.goto(`/messages/${mk.id}`); await settle(page)
  log.markup.conversation = (await deepText(page)).match(/<script>|<b>|&amp;/g)?.length ?? 0
  await snap(page, testInfo, 'traits', 'markup-conversation')
  // extreme numbers
  const big = await byRef(page, 'BK-805343')
  await page.goto(`/bookings/${big.id}`); await settle(page)
  const bigText = await deepText(page)
  log.weightRaw = JSON.stringify(bigText.match(/Gross weight.{0,40}/s)?.[0]); log.extreme = { weightBig: bigText.match(/1\s*,\s*250\s*,\s*000\s*\.\s*555\s*kg/)?.[0] ?? ((await page.locator('body').innerText()).match(/1,250,000\.555\s*kg/)?.[0] ?? null), pallets9999: /9,999/.test(bigText), overflow: realOverflow(await auditOverflow(page)).map(x => `${x.issue} ${x.element} ${x.text}`) }
  await snap(page, testInfo, 'traits', 'extreme-weight')
  const zero = await byRef(page, 'BK-940855')
  await page.goto(`/bookings/${zero.id}`); await settle(page)
  const zeroText = await deepText(page)
  log.extreme.zeroKg = zeroText.match(/\b0\s*kg/)?.[0] ?? null
  log.extreme.zeroPallets = /Pallets\s*0\b/.test(zeroText.replace(/\s+/g, ' '))
  // date edges in site time
  const edges = {}
  for (const key of ['BK-554643', 'BK-390001', 'BK-369699']) {
    const b = await byRef(page, key); const ref = b.ref
    await page.goto(`/bookings/${b.id}`); await settle(page)
    edges[ref] = { startAt: b.startAt, endAt: b.endAt, shown: (await deepText(page)).replace(/\s+/g, ' ').match(/(Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d+ \w+( \d{4})? ?\d{2}:\d{2}–\d{2}:\d{2}( \(\+1 day\)| next day)?/)?.[0] ?? null }
  }
  log.dateEdges = edges
  // round 2: far future (14 months ahead) and two-years-old bookings must show their year on the grid and the detail page
  const all = await allBookings(page)
  const future = all.find(r => /14 months ahead/.test(r.description ?? ''))
  const thisYear = new Date().getFullYear()
  const old = [...all].sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt))[0]
  log.yearShown = {}
  for (const [name, b] of [['future', future], ['twoYearsOld', old]]) {
    const year = String(new Date(b.startAt).getUTCFullYear())
    await page.goto(`/bookings?q=${b.ref}`); await settle(page)
    const gridCell = await page.locator('c2-table.grid').evaluate((el, ref) => (el.rows ?? []).find(r => r.ref === ref)?.start ?? null, b.ref).catch(() => null)
    await page.goto(`/bookings/${b.id}`); await settle(page)
    const detail = (await deepText(page)).replace(/\s+/g, ' ')
    log.yearShown[name] = { ref: b.ref, startAt: b.startAt, year, gridCell, gridHasYear: !!gridCell && gridCell.includes(year), detailHasYear: new RegExp(`\\b${year}\\b`).test(detail.replace(/BK-\d+/g, '')) }
    if (name === 'future') await snap(page, testInfo, 'traits', 'far-future-detail')
  }
  expect.soft(log.yearShown.future.gridHasYear && log.yearShown.twoYearsOld.gridHasYear, `grid shows the year for bookings outside ${thisYear}: ${JSON.stringify(log.yearShown)}`).toBe(true)
  expect.soft(log.yearShown.future.detailHasYear, `detail page shows the year of a booking 14 months ahead: ${JSON.stringify(log.yearShown.future)}`).toBe(true)
  await snap(page, testInfo, 'traits', 'new-year')
  // many-related
  const attrs = await byRef(page, 'BK-463236')
  await page.goto(`/bookings/${attrs.id}`); await settle(page)
  log.many = { attributesShown: await page.locator('c2-key-value-editor, dl, .attrs').first().evaluate(el => el.textContent.split(/Attribute|:/).length).catch(() => null), attrText: ((await deepText(page)).match(/Attribute \d+/g) ?? []).length }
  await snap(page, testInfo, 'traits', 'sixty-attributes')
  const tasks = await byRef(page, 'BK-988651')
  await page.goto(`/bookings/${tasks.id}`); await settle(page)
  log.many.checklistCount = (await deepText(page)).match(/\d+ of 120 done/)?.[0] ?? null
  await snap(page, testInfo, 'traits', 'checklist-120')
  const moved = await byRef(page, 'BK-885937')
  await page.goto(`/bookings/${moved.id}`); await settle(page)
  log.many.historyHeader = (await deepText(page)).match(/History\s*\d+ changes?/)?.[0] ?? null
  await snap(page, testInfo, 'traits', 'moved-45')
  // unicode and emoji in messages, near-duplicates in the picker
  await page.goto('/messages'); await settle(page)
  const convText = await deepText(page)
  log.unicode = { greek: convText.includes('Ψυγεία'), chinese: convText.includes('顺丰冷运'), vietnamese: /Vận tải lạnh/.test(convText) }
  // round 2: later tests push other conversations up the list; open the Chinese carrier's conversation directly when it is not on screen
  if (!log.unicode.chinese) {
    const cn = (await allBookings(page)).find(r => r.carrierName === '顺丰冷运')
    await page.goto(`/messages/${cn.id}`); await settle(page)
    log.unicode.chineseConversation = (await deepText(page)).includes('顺丰冷运')
    log.unicode.chinese = log.unicode.chineseConversation
    await snap(page, testInfo, 'traits', 'chinese-conversation')
  }
  // round 3: the same for the Greek carrier, whose conversation also falls off the first page as other tests post messages
  if (!log.unicode.greek) {
    const gr = (await allBookings(page)).find(r => (r.carrierName ?? '').includes('Ψυγεία'))
    if (gr) {
      await page.goto(`/messages/${gr.id}`); await settle(page)
      log.unicode.greekConversation = (await deepText(page)).includes('Ψυγεία')
      log.unicode.greek = log.unicode.greekConversation
      await snap(page, testInfo, 'traits', 'greek-conversation')
    }
  }
  await page.goto('/bookings/new'); await settle(page)
  await page.getByRole('combobox', { name: 'Carrier' }).click()
  await page.keyboard.type('de graaf')
  await page.waitForTimeout(1500)
  log.nearDuplicates = await page.locator('c2-list-item[id*=autocomplete-listbox]').allTextContents().then(t => t.map(x => x.replace(/\s+/g, ' ').trim()).slice(0, 8))
  await snap(page, testInfo, 'traits', 'near-duplicates-picker')
  // long text in the grid and the conversation list at this width
  await page.goto(`/bookings?q=${(await byRef(page, 'BK-474899')).ref}`); await settle(page)
  log.longGrid = realOverflow(await auditOverflow(page)).map(x => `${x.issue} ${x.element} ${x.text}`)
  await snap(page, testInfo, 'traits', 'long-grid')
  // skewed distribution: door 4 busiest, door 12 nearly empty
  const turn = (await api(page, 'GET', '/turnaround?group=door&from=2026-09-01&to=2026-12-16')).body.groups
  log.skew = turn.map(g => [g.label, g.count])
  await writeJson(`traits-${testInfo.project.name}.json`, log)
  if (testInfo.project.name === 'desktop') expect(log.markup.grid).toBe(true)
  expect(log.markup.detail).toBe(true)
  expect(log.markup.dialogs).toEqual([])
  expect(log.extreme.weightBig).toBeTruthy()
  expect(log.unicode.greek && log.unicode.chinese).toBe(true)
  expect(log.nearDuplicates.length).toBeGreaterThan(2)
})

// Round 4: round 3 found grid cell content cut at its cell edge without an ellipsis at 375px (the cold-load chip after
// "Requested", "No door" after a date with a year). Check every slotted grid cell's visible content against the
// nearest clipping box (crossing slots and shadow roots), on the default, oldest-first, cold-load and far-future lists.
const clippedInGrid = page => page.evaluate(() => {
  const grid = document.querySelector('c2-table.grid'); if (!grid) return { cells: 0, clipped: [] }
  const out = []; let cells = 0
  for (const cell of grid.querySelectorAll(':scope > [slot^="cell:"]')) {
    const cr = cell.getBoundingClientRect(); if (!cr.width || cr.bottom < 0 || cr.top > innerHeight) continue
    cells++
    for (const el of [cell, ...cell.querySelectorAll('*')]) {
      const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) || /^C2-/.test(el.tagName)
      if (!own) continue
      const r = el.getBoundingClientRect(); if (!r.width) continue
      let p = el.parentElement ?? cell, clip = null
      if (el === cell) p = el.assignedSlot ?? el.parentElement
      while (p) { const cs = getComputedStyle(p); if (cs.overflowX !== 'visible') { clip = p; break } p = p.assignedSlot ?? p.parentElement ?? p.getRootNode().host }
      if (!clip) continue
      const c = clip.getBoundingClientRect()
      const hidden = Math.round(Math.max(r.right - c.right, c.left - r.left, r.bottom - c.bottom, c.top - r.top))
      // an element that ellipsises its own text has a way to show it is cut
      const ellipsis = getComputedStyle(el).textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth
      if (hidden > 1 && !ellipsis) out.push({ slot: cell.slot, text: (el.textContent || el.getAttribute('label') || el.tagName).trim().slice(0, 50), tag: el.tagName.toLowerCase(), hiddenPx: hidden, clip: `${clip.tagName.toLowerCase()}.${String(clip.className).slice(0, 30)}` })
    }
  }
  return { cells, clipped: out.filter((x, i, a) => a.findIndex(y => y.slot === x.slot && y.text === x.text) === i).slice(0, 30) }
})

test('grid cells are not cut without an ellipsis', async ({ page }, testInfo) => {
  test.setTimeout(180000)
  await signIn(page, 'ingrid')
  const all = await allBookings(page)
  const future = all.find(r => /14 months ahead/.test(r.description ?? ''))
  const doorless = all.filter(r => !r.door && Math.abs(new Date(r.startAt).getUTCFullYear() - new Date().getFullYear()) >= 1)[0]
  const log = {}
  const views = [['default', '/bookings'], ['oldest', '/bookings?sort=start&dir=asc'], ['frozen', '/bookings?loadType=frozen'], ['chilled', '/bookings?loadType=chilled'], ['requested', '/bookings?status=requested'], ['requested-frozen', '/bookings?status=requested&loadType=frozen'], ['completed-chilled-oldest', '/bookings?status=completed&loadType=chilled&sort=start&dir=asc'], ['future', `/bookings?q=${future?.ref ?? ''}`]]
  if (doorless) views.push(['doorless-other-year', `/bookings?q=${doorless.ref}`])
  for (const [name, url] of views) {
    await page.goto(url); await settle(page); await page.waitForTimeout(800)
    log[name] = await clippedInGrid(page)
    await snap(page, testInfo, 'grid-clip', name)
  }
  await writeJson(`grid-clip-${testInfo.project.name}.json`, log)
  for (const [name, r] of Object.entries(log)) {
    expect.soft(r.cells, `${name}: grid cells rendered`).toBeGreaterThan(0)
    expect.soft(r.clipped, `${name}: content cut at the cell edge without an ellipsis`).toEqual([])
  }
})
