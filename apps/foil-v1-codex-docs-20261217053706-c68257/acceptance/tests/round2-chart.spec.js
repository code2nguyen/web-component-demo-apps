import { run } from './desk.js'
run('exposure', async ({ login, p, wait, photo, expect }) => {
  await login()
  let chart = p.locator('c2-bubble-chart')
  await p.getByRole('heading', { name: 'Run exposure' }).scrollIntoViewIfNeeded()
  await chart.scrollIntoViewIfNeeded()
  await wait(850)
  await photo('visible')
  await expect(chart).toBeVisible()
  console.log('chart points', await chart.evaluate((e) => e.data?.length))
})
