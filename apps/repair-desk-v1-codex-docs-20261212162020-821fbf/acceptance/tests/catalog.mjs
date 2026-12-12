import { build } from '../../web/node_modules/vite/dist/node/index.js'
import { chromium } from 'playwright'
import { resolve } from 'node:path'
const root = resolve('../web')
const [{ output }] = await build({
  configFile: false,
  root,
  logLevel: 'error',
  plugins: [
    {
      name: 'catalog',
      resolveId(id) {
        if (id.endsWith('/catalog')) return root + '/catalog.js'
      },
      load(id) {
        if (id === root + '/catalog.js')
          return "import '@c2n/components/theme.css'; import '@c2n/components/pagination'; import '@c2n/components/date-input'; import '@c2n/components/number-input'; import '@c2n/components/money-input';"
      },
    },
  ],
  build: {
    write: false,
    lib: { entry: 'catalog', formats: ['iife'], name: 'Catalog', fileName: 'catalog' },
  },
})
const browser = await chromium.launch()
const p = await browser.newPage({ viewport: { width: 375, height: 740 } })
await p.setContent(
  '<style>body{margin:0}</style><div style="width:323px"><c2-pagination variant="simple" page="248" total-pages="250"></c2-pagination></div><c2-date-input id="due"></c2-date-input><c2-number-input></c2-number-input><c2-money-input currency="USD"></c2-money-input>',
)
for (const item of output)
  if (item.type === 'chunk') await p.addScriptTag({ content: item.code })
  else if (item.fileName.endsWith('.css')) await p.addStyleTag({ content: item.source })
await p.waitForTimeout(300)
for (const pageTemplate of ['', '{page} / {pageCount}']) {
  console.log(
    await p.evaluate(async (pageTemplate) => {
      let el = document.querySelector('c2-pagination')
      el.pageTemplate = pageTemplate
      await el.updateComplete
      let ul = el.shadowRoot.querySelector('ul')
      return {
        pageTemplate,
        items: ul.innerText,
        available: el.parentNode.offsetWidth,
        width: ul.scrollWidth,
      }
    }, pageTemplate),
  )
}
console.log(
  await p.evaluate(() => {
    let el = document.querySelector('#due')
    el.focus()
    const number = document.querySelector('c2-number-input').shadowRoot.querySelector('input')
    number.value = 'invalid'
    const money = document.querySelector('c2-money-input')
    money.value = 1450
    return {
      date: document.activeElement.localName,
      dateEditor: el.shadowRoot.activeElement?.type,
      numberRaw: number.value,
      moneyValue: money.value,
      amount: money.amount,
    }
  }),
)
await browser.close()
