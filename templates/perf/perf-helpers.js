// c2n benchmark performance harness. Measures what users feel, inside the page:
// - interaction: from the real input event to the frame where the expected UI
//   state appears (completeMs), Event Timing input-to-paint (inpMs; 0 means every
//   event finished under the browser's 16 ms reporting threshold), the longest
//   frame and dropped frames while it happens, layout shift after the result
//   appears (content jumping), and style/layout cost;
// - during load: the same while data loads or refreshes, plus a responsiveness
//   probe that measures how long a user input would wait (probeDelayMs);
// - animation: frame times while an animation runs and which properties it
//   animates (layout-triggering properties are flagged);
// - scroll: frame times while a scroller moves (frameP95Ms, droppedPct);
// - load: LCP, CLS, total blocking time and time until the page is usable.
// Every run uses CPU throttling (default 4x) to stand in for a mid-range device.
// Results are appended as JSON lines to $C2N_PERF_JSON for `trial.mjs perf`.
import { appendFileSync } from 'node:fs'
import os from 'node:os'

export const CPU_THROTTLE = Number(process.env.C2N_CPU_THROTTLE ?? 4)
// trial.mjs perf --quick sets C2N_PERF_QUICK for iteration runs while fixing:
// a quarter of the samples and one warmup. Recorded runs use the full counts.
const QUICK = process.env.C2N_PERF_QUICK === '1'
const quick = (samples, min = 3) => QUICK ? Math.max(min, Math.ceil(samples / 4)) : samples

const pageScript = () => {
  if (window.__c2nPerf) return
  const perf = window.__c2nPerf = { events: [], longtasks: [], loafs: [], shifts: [], frames: [], probes: [], lcp: 0, cls: 0, armedAt: null, inputAt: null, recording: false }
  const observe = (type, handler, extra = {}) => { try { new PerformanceObserver(list => list.getEntries().forEach(handler)).observe({ type, buffered: true, ...extra }) } catch {} }
  observe('event', e => perf.events.push({ name: e.name, start: e.startTime, duration: e.duration }), { durationThreshold: 16 })
  observe('longtask', e => perf.longtasks.push({ start: e.startTime, duration: e.duration }))
  observe('largest-contentful-paint', e => { perf.lcp = e.startTime })
  observe('layout-shift', e => { perf.shifts.push({ start: e.startTime, value: e.value }); if (!e.hadRecentInput) perf.cls += e.value })
  observe('long-animation-frame', e => perf.loafs.push({ start: e.startTime, duration: e.duration, blocking: e.blockingDuration ?? 0, forced: e.scripts?.reduce((sum, s) => sum + (s.forcedStyleAndLayoutDuration ?? 0), 0) ?? 0 }))
  const frameLoop = now => { if (perf.recording) { perf.frames.push(now); requestAnimationFrame(frameLoop) } }
  perf.record = () => { perf.frames = []; if (!perf.recording) { perf.recording = true; requestAnimationFrame(frameLoop) } }
  perf.stopRecording = () => { perf.recording = false }
  // Responsiveness probe: a task every intervalMs; its queueing delay is what a user input would wait.
  perf.startProbe = (intervalMs = 50) => {
    perf.stopProbe(); perf.probes = []
    const tick = expected => {
      perf.probeTimer = setTimeout(() => {
        const now = performance.now()
        perf.probes.push({ at: now, delay: Math.max(0, now - expected) })
        tick(now + intervalMs)
      }, intervalMs)
    }
    tick(performance.now() + intervalMs)
  }
  perf.stopProbe = () => clearTimeout(perf.probeTimer)
  const frameStats = (from, to) => {
    const times = perf.frames.filter(t => t >= from && t <= to)
    const deltas = times.slice(1).map((t, i) => t - times[i])
    return { maxFrameMs: deltas.length ? Math.max(...deltas) : 0, droppedPct: deltas.length ? 100 * deltas.filter(d => d > 25).length / deltas.length : 0, frames: deltas.length }
  }
  perf.frameStats = frameStats
  for (const type of ['pointerdown', 'mousedown', 'keydown', 'input', 'wheel', 'touchstart', 'dragstart']) {
    addEventListener(type, event => { if (perf.armedAt !== null && perf.inputAt === null) perf.inputAt = event.timeStamp || performance.now() }, { capture: true, passive: true })
  }
  // Finds elements through open shadow roots, because c2n components render in shadow DOM.
  const deepAll = (selector, root = document) => {
    const found = [...root.querySelectorAll(selector)]
    for (const el of root.querySelectorAll('*')) if (el.shadowRoot) found.push(...deepAll(selector, el.shadowRoot))
    return found
  }
  // An explicit path avoids walking unrelated components on every frame.
  // Re-resolve the hosts each time because a route change may replace them.
  const matches = cond => {
    if (cond.shadowPath === undefined) return deepAll(cond.selector)
    if (!Array.isArray(cond.shadowPath)) throw new Error('shadowPath must be an array of host selectors')
    let roots = [document]
    for (const host of cond.shadowPath) {
      roots = roots.flatMap(root => [...root.querySelectorAll(host)].map(el => el.shadowRoot).filter(Boolean))
    }
    return roots.flatMap(root => [...root.querySelectorAll(cond.selector)])
  }
  const snapshot = (cond, els) => els.map(el => `${el.textContent}|${cond.attribute ? el.getAttribute(cond.attribute) : ''}`).join('\n')
  const met = (cond, initial) => {
    const els = matches(cond)
    if (cond.changed && snapshot(cond, els) === initial) return false
    const needsLayout = cond.count !== undefined || cond.minCount !== undefined || cond.visible !== undefined || cond.text !== undefined
    if (!needsLayout) return true
    const visible = els.filter(el => el.getClientRects().length > 0)
    if (cond.count !== undefined && visible.length !== cond.count) return false
    if (cond.minCount !== undefined && visible.length < cond.minCount) return false
    if (cond.visible === true && !visible.length) return false
    if (cond.visible === false && visible.length) return false
    if (cond.text !== undefined && !visible.some(el => el.textContent.includes(cond.text))) return false
    return true
  }
  perf.loaded = cond => {
    if (cond.changed) throw new Error('Load needs a readiness signal, not a change from a previous page')
    // Keep the original document-only presence check for plain load selectors.
    const scoped = { shadowPath: [], ...cond }
    if (cond.visible !== undefined || cond.text !== undefined || cond.count !== undefined) return met(scoped)
    return matches(scoped).length >= (cond.minCount ?? 1)
  }
  perf.arm = (cond, { probe = false } = {}) => {
    const initial = cond.changed ? snapshot(cond, matches(cond)) : null
    perf.armedAt = performance.now(); perf.inputAt = null; perf.events.length = 0
    perf.record()
    if (probe) perf.startProbe()
    perf.done = new Promise((resolve, reject) => {
      const limit = performance.now() + (cond.timeoutMs ?? 15000)
      const check = () => {
        try {
          if (perf.inputAt !== null && met(cond, initial)) return resolve(performance.now())
        } catch (error) {
          return reject(error)
        }
        if (performance.now() > limit) return reject(new Error(`condition not met: ${JSON.stringify(cond)}`))
        requestAnimationFrame(check)
      }
      requestAnimationFrame(check)
    })
  }
  perf.collect = async ({ settleMs = 1000 } = {}) => {
    let doneAt
    try {
      doneAt = await perf.done
      await new Promise(resolve => setTimeout(resolve, settleMs))
    } finally {
      perf.stopRecording(); perf.stopProbe()
      perf.armedAt = null
    }
    const start = perf.inputAt
    const inp = perf.events.filter(e => e.start >= start - 1).reduce((max, e) => Math.max(max, e.duration), 0)
    const blocking = perf.longtasks.filter(t => t.start >= start - 1 && t.start <= doneAt).reduce((sum, t) => sum + Math.max(0, t.duration - 50), 0)
    const frames = frameStats(start, doneAt + 100)
    const shiftAfterDone = perf.shifts.filter(s => s.start > doneAt && s.start <= doneAt + settleMs).reduce((sum, s) => sum + s.value, 0)
    const forcedLayoutMs = perf.loafs.filter(l => l.start + l.duration >= start && l.start <= doneAt).reduce((sum, l) => sum + l.forced, 0)
    const probeDelays = perf.probes.filter(p => p.at >= start && p.at <= doneAt + 100).map(p => p.delay)
    return { completeMs: doneAt - start, inpMs: inp, blockingMs: blocking, maxFrameMs: frames.maxFrameMs, droppedPct: frames.droppedPct, shiftAfterDone, forcedLayoutMs, probeDelays }
  }
  const metaKeys = new Set(['offset', 'computedOffset', 'easing', 'composite'])
  const composited = new Set(['transform', 'opacity', 'filter', 'backdropFilter', 'translate', 'scale', 'rotate'])
  // Properties that lay out on every frame while they animate. Discrete ones
  // (display, overlay, position, visibility, content-visibility) flip once at the
  // start or end, the standard way to animate in and out of the top layer, so
  // they are not layout animations.
  const layoutProps = /^(width|height|min|max|top|left|right|bottom|inset|margin|padding|border.*Width|fontSize|lineHeight|letterSpacing|flex|grid|gap|columnGap|rowGap)/
  // Records frames and the properties of every running CSS/WAAPI animation for durationMs.
  perf.watchAnimations = durationMs => new Promise(resolve => {
    const props = new Map()
    const begin = performance.now()
    perf.record()
    // document.getAnimations() misses animations inside shadow roots (web
    // components such as c2n animate there), so walk every open shadow root.
    const animations = () => {
      const found = [...document.getAnimations()]
      const visit = root => { for (const el of root.querySelectorAll('*')) if (el.shadowRoot) { found.push(...el.shadowRoot.getAnimations()); visit(el.shadowRoot) } }
      visit(document)
      return found
    }
    const scan = () => {
      for (const animation of animations()) {
        if (animation.playState !== 'running') continue
        const target = animation.effect?.target
        for (const frame of animation.effect?.getKeyframes?.() ?? []) for (const key of Object.keys(frame)) if (!metaKeys.has(key)) props.set(key, target?.localName ?? '?')
      }
      if (performance.now() - begin < durationMs) requestAnimationFrame(scan)
      else {
        perf.stopRecording()
        const stats = frameStats(begin, performance.now())
        const animated = [...props.keys()]
        const times = perf.frames
        const deltas = times.slice(1).map((t, i) => t - times[i]).sort((a, b) => a - b)
        resolve({ ...stats, frameP95Ms: deltas.length ? deltas[Math.ceil(0.95 * deltas.length) - 1] : 0, animated, layoutAnimated: animated.filter(p => layoutProps.test(p)), paintAnimated: animated.filter(p => !composited.has(p) && !layoutProps.test(p)), targets: [...new Set(props.values())] })
      }
    }
    requestAnimationFrame(scan)
  })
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
const sessions = new WeakMap()

export async function preparePerf(page) {
  await page.addInitScript(pageScript)
  const client = await page.context().newCDPSession(page)
  await client.send('Emulation.setCPUThrottlingRate', { rate: CPU_THROTTLE })
  await client.send('Performance.enable')
  sessions.set(page, client)
  return client
}

// Chrome's own counters: layouts, style recalculations and their durations.
async function renderCost(page) {
  const client = sessions.get(page)
  if (!client) return null
  const { metrics } = await client.send('Performance.getMetrics')
  const get = name => metrics.find(m => m.name === name)?.value ?? 0
  return { layoutCount: get('LayoutCount'), layoutMs: get('LayoutDuration') * 1000, styleCount: get('RecalcStyleCount'), styleMs: get('RecalcStyleDuration') * 1000 }
}
const costDelta = (before, after) => before && after ? Object.fromEntries(Object.keys(after).map(key => [key, after[key] - before[key]])) : null

async function sampleRuns(page, { action, until, reset, cleanup, samples, warmup, probe, settleMs }) {
  samples = quick(samples); warmup = QUICK ? Math.min(warmup, 1) : warmup
  const runs = []
  for (let i = 0; i < samples + warmup; i++) {
    try {
      if (reset) await reset(i)
      const before = await renderCost(page)
      await page.evaluate(([cond, options]) => window.__c2nPerf.arm(cond, options), [until, { probe }])
      await action(i)
      const sample = await page.evaluate(options => window.__c2nPerf.collect(options), { settleMs })
      const cost = costDelta(before, await renderCost(page))
      if (i >= warmup) runs.push({ ...sample, ...(cost ?? {}) })
    } finally {
      if (cleanup) await cleanup(i)
    }
  }
  return runs
}

function summarize(runs) {
  const pick = key => runs.map(r => r[key]).filter(v => v !== undefined)
  return {
    samples: runs.length,
    completeP50Ms: percentile(pick('completeMs'), 50), completeP95Ms: percentile(pick('completeMs'), 95), maxMs: percentile(pick('completeMs'), 100),
    inpP95Ms: percentile(pick('inpMs'), 95), blockingP95Ms: percentile(pick('blockingMs'), 95),
    maxFrameP95Ms: percentile(pick('maxFrameMs'), 95), droppedPct: percentile(pick('droppedPct'), 50),
    shiftAfterDoneMax: Math.round(Math.max(0, ...pick('shiftAfterDone')) * 1000) / 1000,
    forcedLayoutP95Ms: percentile(pick('forcedLayoutMs'), 95),
    layoutP95Ms: percentile(pick('layoutMs'), 95), styleP95Ms: percentile(pick('styleMs'), 95), layoutCountP95: percentile(pick('layoutCount'), 95)
  }
}

/**
 * Measures one interaction many times.
 * id: the case's interaction ID (P1, P2, ...).
 * action(i): performs the user input with Playwright (click, type, press, drag).
 * until: the UI state that means "done", checked every frame in the page:
 * shadowPath: [] searches only the document. Each entry enters an open shadow root.
 * Omit for recursive interaction search. Load defaults to the document.
 *   { selector, shadowPath?, count | minCount | text | visible | changed: true, attribute?, timeoutMs? }
 * reset(i): optional setup before every sample, including warmups (not timed).
 * cleanup(i): optional teardown after each attempt, even on failure. Make it
 * safe after partial setup and restore only the records this attempt changed.
 * Both callbacks also apply to measureDuringLoad.
 */
export async function measureInteraction(page, testInfo, id, { action, until, reset, cleanup, samples = 20, warmup = 2, settleMs = 1000 }) {
  const runs = await sampleRuns(page, { action, until, reset, cleanup, samples, warmup, probe: false, settleMs })
  return record({ type: 'interaction', id, ...summarize(runs) }, testInfo)
}

/**
 * Measures a data load or refresh (navigation that fetches, a refresh button, polling,
 * a real-time update, infinite scroll) and whether the UI stays responsive meanwhile.
 * action(i) starts the load (for polling, trigger it, e.g. by advancing a test hook or
 * clicking refresh); until is the state once the new data is visible.
 * probeDelayP95Ms is how long a click or keypress would have waited while loading.
 */
export async function measureDuringLoad(page, testInfo, id, { action, until, reset, cleanup, samples = 10, warmup = 1, settleMs = 1000 }) {
  const runs = await sampleRuns(page, { action, until, reset, cleanup, samples, warmup, probe: true, settleMs })
  const delays = runs.flatMap(r => r.probeDelays ?? [])
  return record({ type: 'during-load', id, ...summarize(runs), probeSamples: delays.length, probeDelayP95Ms: percentile(delays, 95), probeDelayMaxMs: percentile(delays, 100) }, testInfo)
}

/**
 * Measures an animation or transition (drawer, dialog, accordion, toast, reorder, theme switch).
 * action(i) starts it; it is observed for durationMs. Reports frame times and the animated
 * CSS properties: layoutAnimated lists layout-triggering properties (width, height, top, margin...),
 * which should be transform or opacity instead.
 */
export async function measureAnimation(page, testInfo, id, { action, reset, durationMs = 1000, samples = 5 }) {
  samples = quick(samples, 2)
  const runs = []
  for (let i = 0; i < samples; i++) {
    if (reset) await reset(i)
    const before = await renderCost(page)
    const watching = page.evaluate(ms => window.__c2nPerf.watchAnimations(ms), durationMs)
    await action(i)
    const run = await watching
    const cost = costDelta(before, await renderCost(page))
    runs.push({ ...run, layoutsPerFrame: cost && run.frames ? cost.layoutCount / run.frames : null })
  }
  const unique = key => [...new Set(runs.flatMap(r => r[key]))]
  return record({ type: 'animation', id, samples: runs.length, frameP95Ms: percentile(runs.map(r => r.frameP95Ms), 95), maxFrameP95Ms: percentile(runs.map(r => r.maxFrameMs), 95), droppedPct: percentile(runs.map(r => r.droppedPct), 50), animated: unique('animated'), layoutAnimated: unique('layoutAnimated'), layoutAnimations: unique('layoutAnimated').length, paintAnimated: unique('paintAnimated'), targets: unique('targets'), layoutsPerFrameP95: percentile(runs.map(r => r.layoutsPerFrame).filter(v => v !== null), 95), detected: unique('animated').length > 0 }, testInfo)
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
  samples = quick(samples, 2)
  const runs = []
  for (let i = 0; i < samples; i++) {
    await page.goto('about:blank')
    const started = Date.now()
    await page.goto(url, { waitUntil: 'commit' })
    if (until) await page.waitForFunction(cond => window.__c2nPerf?.loaded(cond), until, { polling: 'raf', timeout: 30000 })
    else await page.waitForLoadState('load')
    const usableMs = Date.now() - started
    await page.waitForTimeout(500)
    runs.push({ usableMs, ...await page.evaluate(() => ({ lcp: window.__c2nPerf.lcp, cls: window.__c2nPerf.cls, tbt: window.__c2nPerf.longtasks.reduce((s, t) => s + Math.max(0, t.duration - 50), 0) })) })
  }
  return record({ type: 'load', id, samples: runs.length, lcpP95Ms: percentile(runs.map(r => r.lcp), 95), clsMax: Math.round(Math.max(...runs.map(r => r.cls)) * 1000) / 1000, tbtP95Ms: percentile(runs.map(r => r.tbt), 95), usableP95Ms: percentile(runs.map(r => r.usableMs), 95) }, testInfo)
}
