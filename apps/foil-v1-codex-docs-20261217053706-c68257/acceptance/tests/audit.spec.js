import { run } from './desk.js'
run(
  'screens',
  async ({
    p,
    go,
    photo,
    login,
    wait,
    click,
    expectNoHorizontalScroll,
    expectNoSeriousAxe,
    failResponses,
  }) => {
    await go('login')
    await wait()
    await photo('login')
    await expectNoSeriousAxe(p)
    await login()
    for (let x of ['holds', 'proof?id=1', 'trace?id=1', 'inbox', 'settings', 'account']) {
      await go(x)
      await p.reload()
      await p.goBack()
      await wait(300)
      await p.goForward()
      await wait(650)
      if (x === 'holds') {
        await p.locator('.plot').scrollIntoViewIfNeeded()
        await wait(700)
        await p.getByRole('heading', { name: 'Holds', exact: true }).scrollIntoViewIfNeeded()
        await wait(300)
      }
      await photo(x.split('?')[0])
      await expectNoHorizontalScroll(p)
      try {
        await expectNoSeriousAxe(p)
      } catch (e) {
        console.log('AXE', x, e.message.slice(0, 500))
      }
      if (x === 'holds') {
        await click('Press filter')
        await wait()
        console.log(
          (
            await p
              .locator('c2-tree:visible')
              .first()
              .evaluate((t) => t.outerHTML)
          ).slice(0, 600),
        )
        await photo('tree')
        await click('Press filter')
        await click('New hold')
        await wait()
        await photo('drawer')
      }
      if (x === 'settings') {
        await p.getByRole('switch').click()
        await wait()
        console.log(await p.locator('main').ariaSnapshot())
        await click('Discard')
        await wait()
        console.log(await p.locator('main').ariaSnapshot())
        await photo('discard')
      }
    }
  },
)
run('system', async ({ p, go, photo, login, wait, failResponses, click }) => {
  await login()
  p.on('response', (x) => {
    if (x.status() >= 400 || x.request().resourceType() === 'document')
      console.log(x.url(), x.status())
  })
  for (let x of ['unknown', 'proof?id=999999']) {
    await go(x)
    await wait()
    if (x === 'holds') {
      await p.locator('.plot').scrollIntoViewIfNeeded()
      await wait(700)
      await p.getByRole('heading', { name: 'Holds', exact: true }).scrollIntoViewIfNeeded()
      await wait(300)
    }
    await photo(x.split('?')[0])
  }
  await go('holds')
  await wait()
  await failResponses(p, '**/api/holds**', { status: 503 })
  await click('Refresh holds')
  await wait()
  await photo('unavailable')
  await p.context().clearCookies()
  await go('account')
  await wait()
  await photo('expired')
  await login('ana')
  await go('proof?id=1')
  await wait()
  await photo('denied')
})
