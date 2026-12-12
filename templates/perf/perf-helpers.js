// c2n benchmark performance harness. Measures what users feel, inside the page:
// - interaction: from the real input event to the frame where the expected UI
//   state appears (completeMs), plus Event Timing input-to-paint (inpMs; 0 means
//   every event finished under the browser's 16 ms reporting threshold);
// - scroll: frame times while a scroller moves (frameP95Ms, droppedPct);
// - load: LCP, CLS, total blocking time and time until the page is usable.
// Every run uses CPU throttling (default 4x) to stand in for a mid-range device.
// Results are appended as JSON lines to $C2N_PERF_JSON for `trial.mjs perf`.
import { appendFileSync } from 'node:fs'
import os from 'node:os'

export const CPU_THROTTLE = Number(process.env.C2N_CPU_THROTTLE ?? 4)

const pageScript = () => {
  if (window.__c2nPerf) return
  const perf = window.__c2nPerf = { events: [], longtasks: [], lcp: 0, cls: 0, armedAt: null, inputAt: null }
  const observe = (type, handler, extra = {}) => { try { new PerformanceObserver(list => list.getEntries().forEach(handler)).observe({ type, buffered: true, ...extra }) } catch {} }
  observe('event', e => perf.events.push({ name: e.name, start: e.startTime, duration: e.duration }), { durationThreshold: 16 })
  observe('longtask', e => perf.longtasks.push({ start: e.startTime, duration: e.duration }))
  observe('largest-contentful-paint', e => { perf.lcp = e.startTime })
  observe('layout-shift', e => { if (!e.hadRecentInput) perf.cls += e.value })
  for (const type of ['pointerdown', 'mousedown', 'keydown', 'input', 'wheel', 'touchstart', 'dragstart']) {
    addEventListener(type, event => { if (perf.armedAt !== null && perf.inputAt === null) perf.inputAt = event.timeStamp || performance.now() }, { capture: true, passive: true })
  }
  // Finds elements through open shadow roots, because c2n components render in shadow DOM.
  const deepAll = (selector, root = document) => {
    const found = [...root.querySelectorAll(selector)]
    for (const el of root.querySelectorAll('*')) if (el.shadowRoot) found.push(...deepAll(selector, el.shadowRoot))
    return found
  }
  const snapshot = cond => deepAll(cond.selector).map(el => `${el.textContent}|${cond.attribute ? el.getAttribute(cond.attribute) : ''}`).join('\n')
  const met = (cond, initial) => {
    const els = deepAll(cond.selector)
    const visible = els.filter(el => el.getClientRects().length > 0)
    if (cond.count !== undefined && visible.length !== cond.count) return false
    if (cond.minCount !== undefined && visible.length < cond.minCount) return false
    if (cond.visible === true && !visible.length) return false
    if (cond.visible === false && visible.length) return false
    if (cond.text !== undefined && !visible.some(el => el.textContent.includes(cond.text))) return false
    if (cond.changed && snapshot(cond) === initial) return false
    return true
  }
  perf.arm = cond => {
    perf.armedAt = performance.now(); perf.inputAt = null; perf.events.length = 0
    const initial = cond.changed ? snapshot(cond) : null
    perf.done = new Promise((resolve, reject) => {
      const limit = performance.now() + (cond.timeoutMs ?? 15000)
      const check = () => {
        if (perf.inputAt !== null && met(cond, initial)) return resolve(performance.now())
        if (performance.now() > limit) return reject(new Error(`condition not met: ${JSON.stringify(cond)}`))
        requestAnimationFrame(check)
      }
      requestAnimationFrame(check)
    })
  }
  perf.collect = async () => {
    const doneAt = await perf.done
    const start = perf.inputAt
    const inp = perf.events.filter(e => e.start >= start - 1).reduce((max, e) => Math.max(max, e.duration), 0)
    const blocking = perf.longtasks.filter(t => t.start >= start - 1 && t.start <= doneAt).reduce((sum, t) => sum + Math.max(0, t.duration - 50), 0)
    perf.armedAt = null
    return { completeMs: doneAt - start, inpMs: inp, blockingMs: blocking }
  }
  perf.scroll = (selector, { distance = 20000, durationMs = 3000 } = {}) => new Promise(resolve => {
    const target = selector ? deepAll(selector)[0] : document.scrollingElement
    if (!target) throw new Error(`no scroller ${selector}`)
    const frames = []
    const startTop = target.scrollTop
    let last = performance.now()
    const begin = last
    const step = now => {
      frames.push(now - last); last = now
      const progress = Math.min(1, (now - begin) / durationMs)
      target.scrollTop = startTop + distance * progress
      if (progress < 1) requestAnimationFrame(step)
      else resolve({ frames: frames.slice(1), moved: target.scrollTop - startTop })
    }
    requestAnimationFrame(step)
  })
}

const percentile = (values, p) => {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  return Math.round(sorted[Math.min(sorted.length - 1, Math.ceil(p / 100 * sorted.length) - 1)] * 10) / 10
}

function record(entry, testInfo) {
  const file = process.env.C2N_PERF_JSON
  const line = { ...entry, project: testInfo?.project.name ?? null, viewport: testInfo?.project.use?.viewport ?? null, cpuThrottle: CPU_THROTTLE, cpu: os.cpus()[0]?.model ?? null, at: new Date().toISOString() }
  if (file) appendFileSync(file, `${JSON.stringify(line)}\n`)
  return line
}

// Call once per test before navigating.
export async function preparePerf(page) {
  await page.addInitScript(pageScript)
  const client = await page.context().newCDPSession(page)
  await client.send('Emulation.setCPUThrottlingRate', { rate: CPU_THROTTLE })
  return client
}

/**
 * Measures one interaction many times.
 * id: the case's interaction ID (P1, P2, ...).
 * action(i): performs the user input with Playwright (click, type, press, drag).
 * until: the UI state that means "done", checked every frame in the page:
 *   { selector, count | minCount | text | visible | changed: true, attribute?, timeoutMs? }
 * reset(i): optional, restores the starting state between samples (not timed).
 */
export async function measureInteraction(page, testInfo, id, { action, until, reset, samples = 20, warmup = 2 }) {
  const runs = []
  for (let i = 0; i < samples + warmup; i++) {
    if (reset) await reset(i)
    await page.evaluate(cond => window.__c2nPerf.arm(cond), until)
    await action(i)
    const sample = await page.evaluate(() => window.__c2nPerf.collect())
    if (i >= warmup) runs.push(sample)
  }
  const pick = key => runs.map(r => r[key])
  return record({ type: 'interaction', id, samples: runs.length, completeP50Ms: percentile(pick('completeMs'), 50), completeP95Ms: percentile(pick('completeMs'), 95), inpP95Ms: percentile(pick('inpMs'), 95), blockingP95Ms: percentile(pick('blockingMs'), 95), maxMs: percentile(pick('completeMs'), 100) }, testInfo)
}

// Scrolls a list or grid (selector, or the page when null) and measures frame times.
export async function measureScroll(page, testInfo, id, selector, { distance = 20000, durationMs = 3000, repeats = 3 } = {}) {
  const frames = []
  let moved = 0
  for (let i = 0; i < repeats; i++) {
    const run = await page.evaluate(([s, o]) => window.__c2nPerf.scroll(s, o), [selector, { distance: i % 2 ? -distance : distance, durationMs }])
    frames.push(...run.frames)
    moved += Math.abs(run.moved)
  }
  const dropped = frames.filter(f => f > 1.5 * (1000 / 60)).length
  return record({ type: 'scroll', id, samples: frames.length, frameP50Ms: percentile(frames, 50), frameP95Ms: percentile(frames, 95), droppedPct: Math.round(1000 * dropped / Math.max(1, frames.length)) / 10, movedPx: moved }, testInfo)
}

// Loads a URL cold `samples` times and measures LCP, CLS, blocking time and time to usable.
export async function measureLoad(page, testInfo, id, url, { until, samples = 5 } = {}) {
  const runs = []
  for (let i = 0; i < samples; i++) {
    await page.goto('about:blank')
    const started = Date.now()
    await page.goto(url, { waitUntil: 'commit' })
    if (until) await page.waitForFunction(cond => { const els = document.querySelectorAll(cond.selector); return cond.minCount ? els.length >= cond.minCount : els.length > 0 }, until, { polling: 'raf', timeout: 30000 })
    else await page.waitForLoadState('load')
    const usableMs = Date.now() - started
    await page.waitForTimeout(500)
    runs.push({ usableMs, ...await page.evaluate(() => ({ lcp: window.__c2nPerf.lcp, cls: window.__c2nPerf.cls, tbt: window.__c2nPerf.longtasks.reduce((s, t) => s + Math.max(0, t.duration - 50), 0) })) })
  }
  return record({ type: 'load', id, samples: runs.length, lcpP95Ms: percentile(runs.map(r => r.lcp), 95), clsMax: Math.round(Math.max(...runs.map(r => r.cls)) * 1000) / 1000, tbtP95Ms: percentile(runs.map(r => r.tbt), 95), usableP95Ms: percentile(runs.map(r => r.usableMs), 95) }, testInfo)
}
