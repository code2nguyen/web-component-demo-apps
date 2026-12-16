import { test } from '@playwright/test'
import {
  measureAnimation,
  measureDuringLoad,
  measureInteraction,
  measureLoad,
  measureScroll,
  preparePerf,
} from './helpers.js'
import { login, click, row } from '../e2e/session.js'
test.beforeEach(async ({ page }) => {
  await preparePerf(page)
  await login(page)
  page.setDefaultTimeout(10000)
})
const change = (attribute) => ({
  selector: '[' + attribute + ']',
  changed: true,
  attribute,
  timeoutMs: 4000,
})
const target = (selector) => ({ selector, visible: true, timeoutMs: 4000 })
for (let n = 1; n <= 12; n++)
  test('P' + n, async ({ page: p }, info) => {
    const id = 'P' + n
    const measure = (action, until, reset) =>
      measureInteraction(p, info, id, {
        action,
        until,
        reset,
        samples: 15,
        warmup: 1,
        settleMs: 300,
      })
    const during = (action, until, reset) =>
      measureDuringLoad(p, info, id, {
        action,
        until,
        reset,
        samples: 8,
        warmup: 1,
        settleMs: 500,
      })
    const open = () => row(p).click()
    async function close() {
      if (await p.locator('c2-textarea').count()) {
        await click(p, 'Discard')
        await click(p, 'Discard edits')
        await p.locator('c2-textarea').waitFor({ state: 'detached' })
        await p.waitForTimeout(300)
      }
    }
    switch (n) {
      case 1:
        return measureLoad(p, info, id, '/', {
          until: { selector: 'c2-table' },
          samples: 4,
        })
      case 2:
        return measure(
          (i) =>
            p
              .locator(
                'c2-select c2-list-item[value=' +
                  (i % 2 ? 'closed' : 'open') +
                  ']',
              )
              .click(),
          change('data-revision'),
          () => p.locator('c2-select').click(),
        )
      case 3:
        return measure(() => click(p, 'Weight'), change('data-revision'))
      case 4:
        return measure(open, target('c2-textarea'), close)
      case 5:
        await p.locator('c2-search-field input').focus()
        return measure(
          (i) => p.keyboard.press(i % 2 ? 'Backspace' : 'c'),
          change('data-query'),
        )
      case 6:
        return during(
          () => click(p, 'Chat'),
          target('c2-chat-message-list'),
          async (i) => {
            if (i) {
              await click(p, 'Loads')
              await row(p).waitFor()
            }
          },
        )
      case 7:
        return during(
          async () => {
            await click(p, 'Refresh')
            await p.locator('c2-search-field input').press('c')
          },
          change('data-revision'),
          async () => {
            await p.locator('c2-search-field input').fill('')
            await p.waitForTimeout(800)
          },
        )
      case 8:
        return measureAnimation(p, info, id, {
          action: open,
          reset: close,
          samples: 4,
          durationMs: 2400,
        })
      case 9:
        await click(p, 'List')
        await p.waitForFunction(
          () => {
            const list = document.querySelector('c2-virtual-list')
            return (
              list?.items.length === 1000 &&
              list.isVirtualized &&
              list.shadowRoot.querySelector('[part~="viewport"]')
                ?.scrollHeight > 20000
            )
          },
          null,
          { timeout: 30000 },
        )
        await p
          .locator('c2-virtual-list [part~="viewport"]')
          .evaluate((el) => (el.dataset.scroller = 'loads'))
        return measureScroll(p, info, id, '[data-scroller=loads]', {
          durationMs: 2600,
        })
      case 10: {
        const reset = async () => {
          if ((await p.locator('[data-flags="0"]').count()) === 0) {
            await p.getByText('Undo', { exact: true }).click()
            await p.locator('[data-flags="0"]').waitFor()
          }
          for (const i of [1, 2])
            await p.locator('c2-table c2-checkbox').nth(i).click()
        }
        await measure(
          () => click(p, 'Flag selected'),
          target('[data-flags="2"]'),
          reset,
        )
        await p.getByText('Undo', { exact: true }).click()
        break
      }
      case 11:
        await open()
        await p.locator('c2-textarea textarea').focus()
        return measure(() => p.keyboard.press('a'), change('data-note'))
      case 12:
        return measure(
          () => p.keyboard.press('Control+k'),
          target('c2-command-item'),
          async (i) => {
            if (i) {
              await p.keyboard.press('Escape')
              await p.waitForTimeout(300)
            }
          },
        )
    }
  })
