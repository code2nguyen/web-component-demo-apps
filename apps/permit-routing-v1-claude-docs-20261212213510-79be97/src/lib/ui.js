// Shared feedback: the toast region, confirmations, the top progress bar, and the c2n
// status panels for loading, empty and error states.
import { html } from 'lit-html'
import { confirm } from '@c2n/components/confirm-dialog'
import { addGuard } from './router.js'

// A modal c2-sheet makes the page's toast region inert (documented by c2-toast-region), so while the
// application drawer is open its own inline region takes the toasts and their Undo buttons stay usable.
export const toastRegion = () => document.querySelector('c2-sheet[open] c2-toast-region[inline]') ?? document.querySelector('c2-toast-region:not([inline])')
export function toast(message, options = {}) {
  return toastRegion()?.show({ message, variant: 'success', duration: 4000, dismissible: true, ...options })
}
export function toastError(error, heading = 'Something went wrong') {
  return toast(error?.message ?? String(error), { variant: 'error', heading, duration: 8000 })
}
// Resolves 'action' when the toast's action is pressed, 'timeout' when it expires.
export function toastWithAction(message, actionLabel, { duration = 5000, variant = 'success' } = {}) {
  const region = toastRegion()
  const id = region.show({ message, variant, duration, actionLabel, dismissible: true, actionPlacement: 'end' })
  return new Promise(resolve => {
    const onAction = e => { if (e.detail?.id === id) { cleanup(); resolve('action') } }
    const onDismiss = e => { if (e.detail?.id === id) { cleanup(); resolve(e.detail?.reason === 'action' ? 'action' : 'timeout') } }
    const cleanup = () => { region.removeEventListener('toast-action', onAction); region.removeEventListener('toast-dismiss', onDismiss) }
    region.addEventListener('toast-action', onAction)
    region.addEventListener('toast-dismiss', onDismiss)
  })
}

export const ask = options => confirm(options)

export const progress = {
  start() { document.querySelector('c2-navigation-progress')?.start() },
  done() { document.querySelector('c2-navigation-progress')?.done() }
}

// Registers an unsaved-changes guard for the current screen; returns its remover.
export function guardUnsaved(isDirty, what = 'your changes') {
  const guard = async () => {
    if (!isDirty()) return true
    return ask({ heading: 'Leave without saving?', message: `You have unsaved changes to ${what}. Leave and discard them?`, confirmLabel: 'Leave and discard', cancelLabel: 'Stay', destructive: true })
  }
  guard.dirty = isDirty
  return addGuard(guard)
}

export const errorPanel = (error, retry, back = { href: '/queue', label: 'Back to the queue' }) => {
  const forbidden = error?.status === 403
  const missing = error?.status === 404
  return html`<c2-status-panel status="error" heading=${forbidden ? 'You do not have access to this screen' : missing ? 'Not found' : 'This could not be loaded'}
      description=${error?.message ?? 'Something went wrong.'} data-testid="error-panel">
    <div slot="actions" class="row">
      ${retry && !forbidden && !missing ? html`<c2-button @click=${retry}>Retry</c2-button>` : ''}
      <c2-link-button href=${back.href}>${back.label}</c2-link-button>
    </div>
  </c2-status-panel>`
}

export const debounce = (fn, ms) => {
  let t
  const d = (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms) }
  d.cancel = () => clearTimeout(t)
  d.flush = (...args) => { clearTimeout(t); return fn(...args) }
  return d
}
