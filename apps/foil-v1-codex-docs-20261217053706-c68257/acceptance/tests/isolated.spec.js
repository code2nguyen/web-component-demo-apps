import { test as serialSuite } from '@playwright/test'
serialSuite.describe.configure({ mode: 'default' })
import { test } from '@playwright/test'
import { preparePerf, measureInteraction, measureAnimation } from './perf-helpers.js'
test('Pinned sheet in isolation', async ({ page }, i) => {
  test.skip(!process.env.ISOLATE_FOIL)
  test.setTimeout(80000)
  await preparePerf(page)
  await page.goto('/login')
  await page.locator('c2-password-field').waitFor()
  await page.evaluate(async () => {
    await customElements.whenDefined('c2-sheet')
    document.body.innerHTML =
      '<c2-button>Open sheet</c2-button><c2-sheet label="Edit"><c2-text-field aria-label="Sample"></c2-text-field></c2-sheet>'
    const sheet = document.querySelector('c2-sheet')
    document.querySelector('c2-button').onclick = () => sheet.show()
  })
  let reset = async () => {
      await page.evaluate(() => (document.querySelector('c2-sheet').open = false))
      await page.waitForTimeout(430)
    },
    action = () => page.getByRole('button', { name: 'Open sheet' }).click()
  await measureInteraction(page, i, 'P3', {
    reset,
    action,
    until: { selector: 'c2-text-field', visible: true },
    samples: 15,
    settleMs: 300,
  })
  await measureAnimation(page, i, 'P7', { reset, action, samples: 4 })
})
import { measureDuringLoad } from './perf-helpers.js'
import { desk } from './desk.js'
test('Pinned selector and table without API or app', async ({ page }, i) => {
  test.skip(!process.env.ISOLATE_FOIL)
  test.setTimeout(100000)
  await preparePerf(page)
  await page.goto('/login')
  await page.locator('c2-password-field').waitFor()
  await page.evaluate(async () => {
    await Promise.all(['c2-table', 'c2-tree-select'].map((x) => customElements.whenDefined(x)))
    document.body.innerHTML =
      '<c2-tree-select searchable leaf-only aria-label="Press" style="width:300px"></c2-tree-select><c2-table style="height:500px"></c2-table><output>None</output>'
    const grid = document.querySelector('c2-table'),
      tree = document.querySelector('c2-tree-select')
    tree.items = Array.from({ length: 10 }, (_, i) => ({
      label: 'Site ' + i,
      value: 'Site ' + i,
      children: Array.from({ length: 20 }, (_, j) => ({
        label: 'Press ' + i + '-' + j,
        value: 'Press ' + i + '-' + j,
      })),
    }))
    grid.columns = ['title', 'state', 'press', 'month', 'defects', 'sheets'].map((field) => ({
      field,
      header: field,
      width: '140px',
    }))
    const show = (press) =>
      (grid.rows = Array.from({ length: 10 }, (_, i) => ({
        id: i,
        title: 'Foil registration',
        state: 'Open',
        press,
        month: '2026-01',
        defects: i + 1,
        sheets: 20 + i,
      })))
    show('Press 0-0')
    tree.addEventListener('change', () => {
      show(tree.value[0])
      document.querySelector('output').textContent = tree.value[0]
    })
  })
  await measureInteraction(page, i, 'P2', {
    reset: async (n) => {
      await page.locator('c2-tree-select').getByRole('button').first().click()
      await page
        .getByRole('textbox')
        .first()
        .fill('Press 0-' + (n % 2 ? '3' : '4'))
      await page.waitForTimeout(200)
    },
    action: () =>
      page.locator('c2-tree:visible c2-tree-item[value^="Press "]:visible').first().click(),
    until: { selector: 'output', changed: true },
    samples: 15,
    settleMs: 250,
  })
})
test('Switch between account and holds without a cold reload', async ({ page }, i) => {
  test.skip(!process.env.ISOLATE_FOIL)
  test.setTimeout(60000)
  await preparePerf(page)
  const { login, link, btn } = desk(page, i, 'spa')
  await login()
  await measureDuringLoad(page, i, 'P5', {
    reset: async () => {
      await link('Account')
      await btn('Sign out').waitFor()
    },
    action: () => link('Holds'),
    until: { selector: '#grid[data-ready]', visible: true },
    samples: 8,
    settleMs: 300,
  })
})
test('Standalone press selector mount and idle update', async ({ page }, i) => {
  test.skip(!process.env.ISOLATE_FOIL)
  test.setTimeout(80000)
  await preparePerf(page)
  await page.goto('/login')
  await page.locator('c2-password-field').waitFor()
  await page.evaluate(async () => {
    await customElements.whenDefined('c2-tree-select')
    document.body.innerHTML =
      '<c2-button>Mount</c2-button><c2-button>Refresh</c2-button><output>0</output><div id="mount"></div>'
    const items = Array.from({ length: 10 }, (_, i) => ({
      label: 'Site ' + i,
      value: 'Site ' + i,
      children: Array.from({ length: 20 }, (_, j) => ({
        label: 'Press ' + i + '-' + j,
        value: 'Press ' + i + '-' + j,
      })),
    }))
    const [mount, refresh] = document.querySelectorAll('c2-button')
    mount.onclick = () => {
      const selector = document.createElement('c2-tree-select')
      selector.searchable = true
      selector.leafOnly = true
      selector.items = items
      selector.setAttribute('aria-label', 'Press')
      document.querySelector('#mount').replaceChildren(selector)
    }
    refresh.onclick = () => {
      setTimeout(() => {
        let output = document.querySelector('output')
        output.textContent = String(+output.textContent + 1)
      }, 30)
    }
  })
  await measureDuringLoad(page, i, 'P5', {
    reset: async () => {
      await page.evaluate(() => document.querySelector('#mount').replaceChildren())
      await page.waitForTimeout(100)
    },
    action: () => page.getByRole('button', { name: 'Mount' }).click(),
    until: { selector: 'c2-tree-select', visible: true },
    samples: 8,
    settleMs: 300,
  })
  await measureDuringLoad(page, i, 'P6', {
    action: () => page.getByRole('button', { name: 'Refresh' }).click(),
    until: { selector: 'output', changed: true },
    samples: 8,
    settleMs: 300,
  })
})
