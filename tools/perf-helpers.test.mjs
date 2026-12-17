import assert from 'node:assert/strict'
import test from 'node:test'
import { runInNewContext } from 'node:vm'
import { preparePerf, measureInteraction, measureDuringLoad } from '../templates/perf/perf-helpers.js'

// Exercise the exact script Playwright serializes without requiring a browser install.
async function harness(document) {
  const window = {}
  const frames = []
  const timers = new Map()
  const page = {
    addInitScript(fn) {
      runInNewContext(`(${fn})()`, {
        window, document, performance, addEventListener() {},
        requestAnimationFrame(fn) { frames.push(fn) },
        setTimeout(fn, ms) {
          if (!ms) return queueMicrotask(fn)
          timers.set(fn, ms)
          return fn
        },
        clearTimeout(fn) { timers.delete(fn) }
      })
    },
    context: () => ({ newCDPSession: () => ({ send() {} }) })
  }
  await preparePerf(page)
  return { perf: window.__c2nPerf, timers, tick: () => frames.splice(0).forEach(fn => fn(performance.now())) }
}

test('document signals use one query per sample, skip layout and clean up probes', async () => {
  let queries = 0
  const row = { textContent: 'before', getClientRects() { assert.fail('unexpected layout read') } }
  const { perf, timers, tick } = await harness({
    querySelectorAll(selector) { assert.equal(selector, '#stamp'); queries++; return [row] }
  })
  perf.arm({ selector: '#stamp', shadowPath: [], changed: true }, { probe: true })
  perf.inputAt = performance.now()
  tick()
  row.textContent = 'after'
  tick()
  await perf.collect({ settleMs: 0 })
  assert.equal(queries, 3)
  assert.equal(timers.size, 0)
})

test('load checks actual visibility and nested hosts, including replacement during a measurement', async () => {
  let visible = false
  let field = { textContent: 'before', getClientRects: () => visible ? [{}] : [] }
  const root = (name, children) => ({ querySelectorAll: selector => selector === name || selector === '*' ? children() : [] })
  const inner = { shadowRoot: root('input', () => [field]) }
  const outer = { shadowRoot: root('field-host', () => [inner]) }
  const { perf, tick } = await harness(root('panel-host', () => [outer]))
  const cond = { selector: 'input', shadowPath: ['panel-host', 'field-host'], visible: true }
  assert.equal(perf.loaded(cond), false)
  visible = true
  assert.equal(perf.loaded(cond), true)
  assert.equal(perf.loaded({ selector: 'input' }), false)
  assert.throws(() => perf.loaded({ ...cond, changed: true }), /readiness/)
  for (const shadowPath of [cond.shadowPath, undefined]) {
    perf.arm({ ...cond, shadowPath, changed: true })
    perf.inputAt = performance.now()
    field = { ...field, textContent: field.textContent + '!' }
    tick()
    await perf.collect({ settleMs: 0 })
  }
})

test('an unmet condition stops the timing probe on timeout', async () => {
  const { perf, timers, tick } = await harness({ querySelectorAll: () => [] })
  perf.arm({ selector: 'missing', visible: true, timeoutMs: -1 }, { probe: true })
  tick()
  await assert.rejects(perf.collect(), /condition not met/)
  assert.equal(timers.size, 0)
  assert.equal(perf.recording, false)
})

for (const measure of [measureInteraction, measureDuringLoad]) {
  test(measure.name + ' restores prior state after warmup, last sample and failure', async () => {
    const pinned = new Set(['existing'])
    const page = { evaluate: async () => ({ completeMs: 1 }) }
    const options = {
      samples: 2, warmup: 1,
      reset: () => assert.deepEqual([...pinned], ['existing']),
      action: i => pinned.add(i),
      cleanup: i => pinned.delete(i)
    }
    const result = await measure(page, null, 'P1', options)
    assert.equal(result.samples, 2)
    assert.deepEqual([...pinned], ['existing'])
    await assert.rejects(measure(page, null, 'P1', { ...options, action(i) { pinned.add(i); throw new Error('partial write') } }), /partial write/)
    assert.deepEqual([...pinned], ['existing'])
  })
}
