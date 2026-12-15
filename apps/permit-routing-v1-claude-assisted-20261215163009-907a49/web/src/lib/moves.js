// Routing moves shared by the drawer and the bulk action bar: optimistic group change, one idempotent
// write (moveId), a five-second undo toast, and a rollback with an error when the server refuses.
import { api } from './api.js'
import { toast, uuid } from './app.js'

export async function moveApplications(queue, { ids, fromStep, transition, reason, endpoint = '/api/applications/move', onDone }) {
  const rollback = queue?.patchRows?.(ids, { step_id: transition.to, step_label: transition.toLabel }) ?? (() => {})
  const moveId = uuid()
  const what = ids.length > 1 ? `${ids.length} applications` : 'Application'
  try {
    await api(endpoint, { method: 'POST', body: { ids, fromStep, toStep: transition.to, moveId, ...(reason ? { reason } : {}) } })
  } catch (error) {
    rollback()
    toast({ variant: 'error', heading: 'Move rolled back', message: `${what} stayed in their step: ${error.message}`, duration: 8000 })
    return false
  }
  const undoId = uuid()
  let undone = false
  const id = toast({ variant: 'success', message: `${what} moved to ${transition.toLabel}`, actionLabel: 'Undo', duration: 5000, showProgress: true })
  const region = document.querySelector('c2-toast-region')
  const onAction = async event => {
    if (event.detail?.id !== id || undone) return
    undone = true
    region.removeEventListener('toast-action', onAction)
    const back = queue?.patchRows?.(ids, { step_id: fromStep }) ?? (() => {})
    try {
      await api('/api/applications/undo', { method: 'POST', body: { ids, fromStep, toStep: transition.to, undoId } })
      toast({ variant: 'info', message: `Move undone: ${what.toLowerCase()} back in the previous step` })
      rollback()
    } catch (error) {
      back()
      toast({ variant: 'error', message: `The move could not be undone: ${error.message}` })
    }
    queue?.refresh?.()
    onDone?.()
  }
  region?.addEventListener('toast-action', onAction)
  setTimeout(() => region?.removeEventListener('toast-action', onAction), 7000)
  onDone?.()
  return true
}
