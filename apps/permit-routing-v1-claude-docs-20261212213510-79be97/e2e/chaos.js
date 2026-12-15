// Edge-case helpers for Playwright workflow tests (E1, E2, ... in case.json).
// They make real-world timing and messy data reproducible: racing responses,
// slow and failing requests, double submits, view switches while data loads,
// and text that overflows. Patterns are Playwright URL globs or RegExps that
// match API requests, for example '**/api/expenses**'.
import { expect } from '@playwright/test'

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const ignoreClosed = error => { if (!/closed|disposed|aborted|Route is already handled/i.test(String(error?.message))) throw error }

// Delays matching responses. `ms` is a number or (request, n) => number, where n
// counts matching requests from 0. The server still handles each request for
// real; only the response reaches the page later.
export async function delayResponses(page, pattern, ms) {
  const stats = { requests: 0, delivered: 0, cancelled: 0 }
  await page.route(pattern, async route => {
    const n = stats.requests++
    const wait = typeof ms === 'function' ? ms(route.request(), n) : ms
    try {
      const response = await route.fetch()
      await sleep(wait)
      await route.fulfill({ response })
      stats.delivered++
    } catch (error) { stats.cancelled++; ignoreClosed(error) }
  })
  return stats
}

// Earlier requests answer later than newer ones: the classic stale-result race
// when a user keeps typing or changing filters. Only the newest result may win.
export const outOfOrder = (page, pattern, { firstMs = 1500, stepMs = 400, minMs = 50 } = {}) =>
  delayResponses(page, pattern, (request, n) => Math.max(minMs, firstMs - n * stepMs))

// Fails the next `times` matching requests with an HTTP status, or as a network
// timeout with { timeout: true }, then lets requests through again.
export async function failResponses(page, pattern, { status = 500, times = 1, timeout = false, method } = {}) {
  const stats = { failed: 0, passed: 0 }
  await page.route(pattern, async route => {
    if ((method && route.request().method() !== method.toUpperCase()) || stats.failed >= times) { stats.passed++; return route.fallback() }
    stats.failed++
    if (timeout) return route.abort('timedout')
    return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify({ error: 'Injected failure' }) })
  })
  return stats
}

// Holds matching responses until release(): switch views, type or navigate
// while a request is pending, then let it arrive and check nothing stale shows.
export async function holdResponses(page, pattern) {
  let open
  let gate = new Promise(resolve => { open = resolve })
  const stats = { held: 0, release: () => { open(); gate = Promise.resolve() } }
  await page.route(pattern, async route => {
    stats.held++
    try {
      const response = await route.fetch()
      await gate
      await route.fulfill({ response })
    } catch (error) { ignoreClosed(error) }
  })
  return stats
}

// Counts requests (optionally by method), for example to prove a double-click
// on Save sends exactly one POST.
export function countRequests(page, pattern, method) {
  const matches = typeof pattern === 'string' ? url => new RegExp(`^${pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*/g, '\u0000').replace(/\*/g, '[^/]*').replace(/\u0000/g, '.*').replace(/\?/g, '.')}$`).test(url) : url => pattern.test(url)
  const list = []
  page.on('request', request => {
    if (matches(request.url()) && (!method || request.method() === method.toUpperCase())) list.push({ method: request.method(), url: request.url() })
  })
  return { list, get count() { return list.length } }
}

// Collects console errors, page errors and unhandled rejections. Cancelled
// fetches (AbortError) are expected when a newer request supersedes an older one.
export function watchErrors(page) {
  const errors = []
  const expected = text => /AbortError|aborted|Injected failure|Failed to load resource: the server responded with a status of 5\d\d/i.test(text)
  page.on('console', message => { if (message.type() === 'error' && !expected(message.text())) errors.push(message.text()) })
  page.on('pageerror', error => { if (!expected(String(error))) errors.push(String(error)) })
  return { errors, expectNone: () => expect(errors, 'console errors or unhandled exceptions').toEqual([]) }
}

// Ends the session in the browser, as if it expired or was revoked.
export const expireSession = context => context.clearCookies()

// Finds text that does not fit: content spilling out of its box, text clipped
// without an ellipsis, ellipsis without any way to read the full value (title,
// aria-label, aria-describedby or a tooltip), and elements wider than the
// viewport. Searches through open shadow roots so c2n internals are covered.
export async function auditOverflow(page, { root = 'body', ignore = [] } = {}) {
  return page.evaluate(({ root, ignore }) => {
    const problems = []
    const viewport = document.documentElement.clientWidth
    const describe = el => {
      const parts = []
      for (let node = el; node && parts.length < 4; node = node.parentElement ?? node.getRootNode?.().host) {
        parts.unshift(node.localName + (node.id ? `#${node.id}` : node.classList?.length ? `.${[...node.classList].slice(0, 2).join('.')}` : ''))
      }
      return parts.join(' > ')
    }
    const hasFullText = el => {
      for (let node = el; node; node = node.parentElement ?? node.getRootNode?.().host) {
        if (node.title || node.getAttribute?.('aria-label') || node.getAttribute?.('aria-describedby') || node.getAttribute?.('data-tooltip') || node.localName === 'c2-tooltip') return true
        if (node.localName?.startsWith('c2-') && node.querySelector?.(':scope > c2-tooltip, [slot="tooltip"]')) return true
      }
      return false
    }
    // Report each problem once, on the outermost element that has it.
    const flagged = new Set()
    const up = node => node.parentElement ?? node.getRootNode?.().host ?? null
    const report = (el, problem) => {
      for (let node = up(el); node; node = up(node)) if (flagged.has(node)) return
      flagged.add(el)
      problems.push(problem)
    }
    const ownText = el => [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim()
    const visit = scope => {
      for (const el of scope.querySelectorAll('*')) {
        check(el)
        if (el.shadowRoot) visit(el.shadowRoot)
      }
    }
    const check = el => {
      if (ignore.some(selector => el.matches(selector))) return
      const rect = el.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const style = getComputedStyle(el)
      if (style.visibility === 'hidden' || (style.position === 'fixed' && rect.right <= 0)) return
      if (rect.right > viewport + 1 && style.position !== 'fixed' && !el.closest('[data-allow-overflow]')) {
        const scroller = (() => { for (let n = up(el); n; n = up(n)) { const s = getComputedStyle(n); if (/(auto|scroll|hidden|clip)/.test(s.overflowX)) return n } return null })()
        if (!scroller) return report(el, { issue: 'wider-than-viewport', element: describe(el), text: (el.textContent ?? '').trim().slice(0, 80), px: Math.round(rect.right - viewport) })
      }
      const text = ownText(el) || (el.childElementCount === 0 ? (el.textContent ?? '').trim() : '')
      if (!text) return
      const spill = el.scrollWidth - el.clientWidth
      if (spill <= 1) return
      const found = issue => report(el, { issue, element: describe(el), text: text.slice(0, 80), px: spill })
      if (!/(hidden|clip|auto|scroll)/.test(style.overflowX)) found('text-overflows-box')
      else if (/(auto|scroll)/.test(style.overflowX)) return
      else if (style.textOverflow !== 'ellipsis') found('text-clipped-without-ellipsis')
      else if (!hasFullText(el)) found('truncated-without-full-text')
    }
    visit(document.querySelector(root) ?? document.body)
    return problems
  }, { root, ignore })
}

export async function expectNoOverflow(page, options) {
  const problems = await auditOverflow(page, options)
  expect(problems, JSON.stringify(problems, null, 2)).toEqual([])
}
