import { run } from './desk.js'
run('search', async ({ login, p, q, photo, expect, wait, go, click }) => {
  await login()
  for (let text of ['cafe', 'café']) {
    let reply = p.waitForResponse(
      (r) => r.url().includes('/api/holds?') && new URL(r.url()).searchParams.get('q') === text,
    )
    await q.fill(text)
    let data = await (await reply).json()
    console.log('Search', text, data.count)
    expect(data.count).toBeGreaterThan(0)
    await wait()
    await photo(text === 'cafe' ? 'plain' : 'accent')
  }
  await go('account')
  await click('Copy account ID')
  await photo('copy')
  await go('holds')
  await click('Menu')
  await wait()
  await photo('menu')
})
