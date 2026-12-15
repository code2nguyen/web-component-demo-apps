// Shared app state (the signed-in user and locale), the History API router glue and small UI helpers
// around c2 elements (toasts, confirmations, formatting).
import { LitElement } from 'lit'
import { confirm as c2confirm } from '@c2n/components/confirm-dialog'

export const store = new EventTarget()
store.me = null
store.setMe = me => {
  store.me = me
  if (me) document.documentElement.lang = me.locale ?? 'en'
  store.dispatchEvent(new Event('change'))
}
export const locale = () => store.me?.locale ?? 'en'
export const isDesigner = () => store.me?.role === 'designer'
export const isReviewer = () => store.me?.role === 'reviewer'

// Light-DOM Lit element for app screens, so c2 elements are styled by the app stylesheet and found by tests.
export class AppElement extends LitElement {
  createRenderRoot() { return this }
  connectedCallback() { super.connectedCallback(); this._onStore = () => this.requestUpdate(); store.addEventListener('change', this._onStore) }
  disconnectedCallback() { super.disconnectedCallback(); store.removeEventListener('change', this._onStore) }
}

// ---- routing --------------------------------------------------------------------------------
export const router = new EventTarget()
router.guards = new Set()
export async function navigate(url, { replace = false, force = false } = {}) {
  const target = new URL(url, location.origin)
  if (target.pathname !== location.pathname && !force) {
    for (const guard of router.guards) if (!(await guard())) return false
  }
  history[replace ? 'replaceState' : 'pushState'](null, '', target.pathname + target.search + target.hash)
  router.dispatchEvent(new Event('change'))
  return true
}
// Replaces the query string (filters, open groups, open drawer) without leaving the screen.
export function setQuery(params, { push = false } = {}) {
  const url = new URL(location.href)
  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined || value === '' || value === false || (Array.isArray(value) && !value.length)) url.searchParams.delete(key)
    else url.searchParams.set(key, Array.isArray(value) ? value.join(',') : String(value))
  }
  if (url.href === location.href) return
  history[push ? 'pushState' : 'replaceState'](null, '', url.pathname + url.search)
  if (push) router.dispatchEvent(new Event('query'))
}
export const query = () => Object.fromEntries(new URL(location.href).searchParams)

// ---- feedback -------------------------------------------------------------------------------
export function toast(options) {
  const region = document.querySelector('c2-toast-region')
  return region?.show({ duration: 5000, dismissible: true, ...options })
}
export function dismissToast(id) { document.querySelector('c2-toast-region')?.dismiss(id) }
export const confirmDialog = options => c2confirm(options)

// ---- formatting -----------------------------------------------------------------------------
export const fmtDate = (value, options = { dateStyle: 'medium' }) => value ? new Intl.DateTimeFormat(locale(), { timeZone: 'Europe/Paris', ...options }).format(new Date(value)) : '—'
export const fmtNumber = (value, options = {}) => value === null || value === undefined || Number.isNaN(value) ? '—' : new Intl.NumberFormat(locale(), options).format(value)
export const fmtEuro = cents => cents === null || cents === undefined ? '—' : fmtNumber(cents / 100, { style: 'currency', currency: 'EUR' })
export const text = value => value === null || value === undefined || value === '' ? '—' : String(value)
export const uuid = () => crypto.randomUUID()
export const debounce = (fn, ms) => { let t; const d = (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms) }; d.cancel = () => clearTimeout(t); d.flush = (...a) => { clearTimeout(t); fn(...a) }; return d }
