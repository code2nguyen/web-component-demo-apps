import { expect } from '@playwright/test'
import { journey } from './workshop.js'
import { delayResponses, countRequests } from './chaos.js'
journey('E5', 'mechanic', async ({ p, open, field, save, read, mobile }) => {
  await open(4)
  const value = mobile ? '14.52' : '21.55'
  await field(/Estimate/).fill(value)
  const path = /\/edit$/
  await delayResponses(p, path, 600)
  const writes = countRequests(p, path, 'POST')
  await save()
  await p.keyboard.press('Enter')
  await p.waitForTimeout(750)
  expect(writes.count).toBe(1)
  expect((await read(4)).estimate).toBe(value)
})
