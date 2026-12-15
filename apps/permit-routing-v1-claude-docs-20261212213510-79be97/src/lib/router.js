// History API routing glue with URL query state and unsaved-changes guards.
const routes = []
let current = null
let onChange = () => {}
const guards = new Set()

export function route(pattern, load) {
  const keys = []
  const regex = new RegExp(`^${pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)' })}/?$`)
  routes.push({ pattern, regex, keys, load })
}

export function match(pathname) {
  for (const r of routes) {
    const m = r.regex.exec(pathname)
    if (m) return { ...r, params: Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])) }
  }
  return null
}

// A guard returns true when navigation may proceed (it may ask the user first).
export function addGuard(fn) { guards.add(fn); return () => guards.delete(fn) }
async function allowed() {
  for (const g of [...guards]) if (!(await g())) return false
  return true
}

export async function navigate(to, { replace = false, force = false } = {}) {
  const url = new URL(to, location.origin)
  if (!force && url.pathname !== location.pathname && !(await allowed())) return false
  if (replace) history.replaceState(null, '', url)
  else history.pushState(null, '', url)
  await resolve()
  return true
}

// Changes only the query string (filters, open drawer) without leaving the screen.
export function setQuery(patch, { replace = true } = {}) {
  const url = new URL(location.href)
  for (const [k, v] of Object.entries(patch)) {
    if (v === null || v === undefined || v === '' || v === false || (Array.isArray(v) && !v.length)) url.searchParams.delete(k)
    else url.searchParams.set(k, Array.isArray(v) ? v.join(',') : String(v))
  }
  if (url.href === location.href) return
  if (replace) history.replaceState(null, '', url)
  else history.pushState(null, '', url)
  window.dispatchEvent(new CustomEvent('querychange'))
}

export const query = () => Object.fromEntries(new URL(location.href).searchParams)

async function resolve() {
  const m = match(location.pathname)
  current = m
  await onChange(m)
}

let lastPath = location.pathname
export function start(handler) {
  onChange = handler
  window.addEventListener('popstate', async () => {
    if (location.pathname !== lastPath && !(await allowed())) {
      history.pushState(null, '', lastPath)
      return
    }
    if (location.pathname === lastPath) window.dispatchEvent(new CustomEvent('querychange'))
    else await resolve()
    lastPath = location.pathname
  })
  window.addEventListener('beforeunload', event => {
    if ([...guards].some(g => g.dirty?.())) { event.preventDefault(); event.returnValue = '' }
  })
  // Links are intercepted in the capture phase: c2n link hosts (c2-list-item href, c2-link-button,
  // c2-bottom-nav-item) navigate the document themselves, which would skip the unsaved-changes guards.
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const path = event.composedPath()
    // Components that report link activation through their own cancelable event (c2-notification-center
    // marks an item read on notification-click) opt out with data-own-links; their handler navigates.
    if (path.some(n => n instanceof Element && n.hasAttribute('data-own-links'))) return
    const a = path.find(n => n instanceof Element && (n.localName === 'a' || n.localName.startsWith('c2-')) && n.getAttribute?.('href'))
    if (!a || a.getAttribute('target') === '_blank' || a.hasAttribute('download')) return
    const href = a.getAttribute('href')
    if (href.startsWith('#')) return
    const url = new URL(href, location.origin)
    if (url.origin !== location.origin || url.pathname.startsWith('/api/')) return
    if (url.pathname === location.pathname && url.hash && url.search === location.search) return
    event.preventDefault()
    event.stopPropagation()
    navigate(url.pathname + url.search + url.hash)
  }, true)
  const origPush = history.pushState.bind(history)
  history.pushState = (...args) => { origPush(...args); lastPath = location.pathname }
  const origReplace = history.replaceState.bind(history)
  history.replaceState = (...args) => { origReplace(...args); lastPath = location.pathname }
  return resolve()
}

export const currentRoute = () => current
