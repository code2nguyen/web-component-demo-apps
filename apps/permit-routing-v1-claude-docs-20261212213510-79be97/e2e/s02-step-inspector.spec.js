import { expect, test } from '@playwright/test'
import { apiAs, createType, signIn, flowNode, graphOf, uniq } from './helpers.js'
import { watchErrors } from './chaos.js'

test('S2 inspector edits a public-notice step with team type-ahead, SLA bounds, schema settings and unsaved guard', async ({ page }) => {
  test.setTimeout(120000)
  const errors = watchErrors(page)
  const designer = await apiAs('designer')
  const type = await createType(designer, { name: uniq('S2 inspector') })
  await signIn(page, 'designer', `/routing/${type.id}/edit`)

  // 1. select the public-notice step: name, team, SLA, handbook section and the generated settings fields
  await flowNode(page, 'Public notice').click()
  const inspector = page.getByTestId('inspector')
  await expect(inspector).toBeVisible()
  await expect(inspector.getByRole('textbox', { name: 'Step name' })).toHaveValue('Public notice')
  await expect(inspector.getByText('Responsible review team')).toBeVisible()
  await expect(inspector.getByRole('spinbutton', { name: 'Service-level target (days)' })).toBeVisible()
  await expect(inspector.getByText('Handbook section').first()).toBeVisible()
  await expect(inspector.getByText('Notice days').first()).toBeVisible()
  await expect(inspector.getByText('Publication channel').first()).toBeVisible()

  // 2. team type-ahead among 620 teams, long names readable, picked with arrows and Enter
  const team = inspector.getByRole('combobox').first()
  await team.click()
  await team.pressSequentially('north resid', { delay: 30 })
  await expect(page.getByTestId('team-picker').getByText(/North District – Residential/).first()).toBeVisible()
  await team.press('ArrowDown')
  await team.press('Enter')
  await expect(inspector.getByText(/Current: .*North District – Residential/).first()).toBeVisible()

  // 3. SLA bounds: -1 and 400 refused with a field message; help explains how days count; 0 and 365 accepted
  const sla = inspector.getByRole('spinbutton', { name: 'Service-level target (days)' })
  const saveBar = page.getByTestId('inspector-save-bar')
  for (const bad of ['-1', '400']) {
    await sla.fill(bad)
    const save = saveBar.getByRole('button', { name: 'Save' })
    if (await save.isEnabled()) await save.click()
    await expect(inspector.getByText('Enter a whole number of days from 0 to 365.', { exact: true })).toBeVisible()
  }
  await inspector.getByRole('button', { name: 'How the service-level target counts days' }).click()
  await expect(page.getByText(/counts calendar days from the moment an application enters this step/)).toBeVisible()
  await page.keyboard.press('Escape')
  await sla.fill('0')
  await expect(saveBar.getByRole('button', { name: 'Save' })).toBeEnabled()
  await saveBar.getByRole('button', { name: 'Save' }).click()
  await expect(inspector.getByText('Enter a whole number of days from 0 to 365.', { exact: true })).toHaveCount(0)
  await expect.poll(async () => (await graphOf(designer, type.id)).nodes.find(n => n.id === 'notice').slaDays, { timeout: 10000 }).toBe(0)
  await sla.fill('365')
  await saveBar.getByRole('button', { name: 'Save' }).click()
  await expect.poll(async () => (await graphOf(designer, type.id)).nodes.find(n => n.id === 'notice').slaDays, { timeout: 10000 }).toBe(365)

  // 4. change a setting, select another step without saving: warned, choose to stay, then save
  const noticeDays = inspector.getByRole('spinbutton', { name: /Notice days/ })
  await noticeDays.fill('30')
  await expect(saveBar.getByRole('button', { name: 'Save' })).toBeVisible()
  await flowNode(page, 'Zoning review').click()
  await expect(page.getByText('Discard unsaved step changes?')).toBeVisible()
  await page.getByRole('button', { name: 'Stay' }).click()
  await expect(inspector.getByRole('textbox', { name: 'Step name' })).toHaveValue('Public notice')
  await saveBar.getByRole('button', { name: 'Save' }).click()
  await expect.poll(async () => (await graphOf(designer, type.id)).nodes.find(n => n.id === 'notice').settings.noticeDays, { timeout: 10000 }).toBe(30)

  // persisted after reload
  await page.reload()
  await flowNode(page, 'Public notice').click()
  await expect(inspector.getByRole('spinbutton', { name: 'Service-level target (days)' })).toHaveValue('365')
  await expect(inspector.getByRole('spinbutton', { name: /Notice days/ })).toHaveValue('30')
  await expect(inspector.getByText(/Current: .*North District – Residential/).first()).toBeVisible()

  // 5. a property added to the schema on the server appears below the hand-placed fields without code changes
  const prop = `extra${Date.now().toString(36)}`
  const kinds = (await designer.get('/api/step-kinds')).body
  const schema = structuredClone(kinds.find(k => k.kind === 'public_notice').schema)
  schema.properties[prop] = { type: 'string', title: `Objection mailbox ${prop}`, maxLength: 80, description: 'Where objections are sent.' }
  expect((await designer.put('/api/step-kinds/public_notice', { schema })).status).toBe(200)
  try {
    await page.reload()
    await flowNode(page, 'Public notice').click()
    const added = inspector.locator('.settings-rest').getByRole('textbox', { name: `Objection mailbox ${prop}` })
    await expect(added.first()).toBeVisible()
    const placedBox = await inspector.locator('.settings-grid').boundingBox()
    const addedBox = await added.first().boundingBox()
    expect(addedBox.y).toBeGreaterThan(placedBox.y)
  } finally {
    const now = structuredClone((await designer.get('/api/step-kinds')).body.find(k => k.kind === 'public_notice').schema)
    delete now.properties[prop]
    await designer.put('/api/step-kinds/public_notice', { schema: now })
  }
  errors.expectNone()
  await designer.dispose()
})
