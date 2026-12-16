import assert from 'node:assert/strict'
import { access, readFile, readdir } from 'node:fs/promises'
import test from 'node:test'

const root = new URL('../', import.meta.url)
const readme = await readFile(new URL('README.md', root), 'utf8')

function rows(heading, folder) {
  const section = readme.split('## ' + heading + '\n')[1]?.split('\n## ')[0]
  assert.ok(section, 'Missing README section ' + heading)
  return section.split('\n').filter(line => line.startsWith('|') && line.includes('](' + folder + '/'))
}

for (const entry of await readdir(new URL('apps/', root), { withFileTypes: true })) {
  if (!entry.isDirectory()) continue
  const folder = 'apps/' + entry.name
  const ai = JSON.parse(await readFile(new URL(folder + '/ai.json', root), 'utf8'))
  if (!['completed', 'blocked', 'rejected', 'unfinished'].includes(ai.status)) continue

  test('README indexes ' + entry.name, async () => {
    const catalog = rows('Trial catalog', folder)
    assert.equal(catalog.length, 1, 'Expected one Trial catalog row')
    assert.ok(catalog[0].includes('](' + folder + '/SUMMARY.md)'), 'Missing catalog summary link')
    await access(new URL(folder + '/SUMMARY.md', root))

    const completed = rows('Completed trials', folder)
    if (ai.status !== 'completed') {
      assert.equal(completed.length, 0, 'Blocked, rejected and unfinished trials belong only in the catalog')
      return
    }
    assert.equal(completed.length, 1, 'Expected one Completed trials row')
    for (const file of ['SUMMARY.md', 'REPORT.md']) {
      assert.ok(completed[0].includes('](' + folder + '/' + file + ')'), 'Missing completed trial link to ' + file)
      await access(new URL(folder + '/' + file, root))
    }
    const passed = ai.requirements.filter(item => item.final === 'pass').length
    const result = ai.reviewer.verdict + ' · ' + passed + '/' + ai.requirements.length
    assert.ok(completed[0].toLowerCase().includes('| ' + result + ' |'), 'Expected result ' + result)
  })
}
