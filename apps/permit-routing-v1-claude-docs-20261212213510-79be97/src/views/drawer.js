// Application detail drawer over the queue: fields, document checklist, the handbook section
// of the current step, assignee, routing actions and activity history.
import '@c2n/components/sheet'
import '@c2n/components/tabs'
import '@c2n/components/tabs/tab'
import '@c2n/components/description-list'
import '@c2n/components/description-list/description-item'
import '@c2n/components/checkbox'
import '@c2n/components/timeline'
import '@c2n/components/timeline/timeline-item'
import '@c2n/components/copy-button'
import '@c2n/components/markdown'
import '@c2n/components/autocomplete'
import '@c2n/components/truncate'
import '@c2n/components/tooltip'
import '@c2n/components/badge'
import '@c2n/components/status-light'
import '@c2n/components/skeleton'
import '@c2n/components/confirm-dialog'
import '@c2n/components/textarea'
import '@c2n/components/format-date'
import '@c2n/components/format-number'
import '@c2n/components/relative-time'
import '@c2n/components/link-button'
import '@c2n/components/button'
import '@c2n/components/status-panel'
import '@c2n/components/form-field'
import { html, render, nothing } from 'lit-html'
import { api, latest, isAbort } from '../lib/api.js'
import { session } from '../lib/session.js'
import { toast, toastError, errorPanel } from '../lib/ui.js'
import { sectionOf } from '../lib/markdown.js'

let host = null
let state = null
const run = latest()

function ensureHost() {
  if (!host) { host = document.createElement('div'); host.id = 'drawer-host'; document.body.append(host) }
  return host
}

export function closeDrawer() {
  if (!state) return
  state.closing = true
  const sheet = host?.querySelector('c2-sheet')
  if (sheet?.open) sheet.close()
  state = null
  if (host) render(nothing, host)
}

export function openDrawer({ id, onClose, onMove, onChanged }) {
  ensureHost()
  state = { id, onClose, onMove, onChanged, app: null, error: null, handbook: null, handbookError: null, moving: false, tab: 'tab-details', seen: new Set(['tab-details']) }
  draw()
  const opening = state
  requestAnimationFrame(() => {
    host.querySelector('c2-sheet')?.show?.()
    // The tabbed body (description list, assignee field, checklist) is built once the 280 ms slide is over, so the
    // slide's frames only carry the title, a placeholder and the routing actions.
    setTimeout(() => { if (state === opening) { opening.settled = true; draw() } }, 300)
  })
  load()
}

async function load() {
  const s = state
  if (!s) return
  s.error = null
  draw()
  try {
    const app = await run(signal => api(`/api/applications/${s.id}`, { signal }))
    if (state !== s) return
    s.app = app
    draw()
    // the handbook is fetched once the sheet has slid in, so its parsing never lands in the slide's frames
    setTimeout(() => { if (state === s) loadHandbook(s) }, 450)
  } catch (error) {
    if (isAbort(error) || state !== s) return
    s.error = error
    draw()
  }
}

async function loadHandbook(s) {
  try {
    const hb = await api(`/api/permit-types/${s.app.permit_type_id}/handbook`)
    if (state !== s) return
    s.handbook = hb
    draw()
  } catch (error) { if (state === s) { s.handbookError = error; draw() } }
}

async function route(edge) {
  const s = state
  const transition = { label: edge.label, refusal: edge.refusal, target: edge.targetLabel ?? edge.target }
  if (!s || s.moving) return
  let reason
  if (transition.refusal) {
    const dlg = host.querySelector('#refusal-dialog')
    dlg.querySelector('c2-textarea').value = ''
    reason = await dlg.prompt({ required: true, validate: v => String(v ?? '').trim() ? null : 'Give the reason for the refusal.' })
    if (reason === null) return
    reason = String(reason).trim()
  }
  s.moving = true
  draw()
  const previous = s.app
  s.app = { ...s.app, step_label: transition.target, transitions: [] }
  draw()
  try {
    await s.onMove([s.id], transition, { reason })
    if (state !== s) return
    s.moving = false
    const fresh = await api(`/api/applications/${s.id}`)
    if (state === s) { s.app = fresh; draw() }
  } catch {
    if (state !== s) return
    s.moving = false
    s.app = previous
    draw()
  }
}

async function toggleDoc(doc, checked) {
  const s = state
  try {
    await api(`/api/applications/${s.id}/documents/${doc.id}`, { method: 'PATCH', body: { checked } })
    doc.checked = checked
  } catch (error) { toastError(error, 'The checklist was not saved'); draw() }
}

async function assign(user) {
  const s = state
  try {
    s.app = await api(`/api/applications/${s.id}/assignee`, { method: 'PATCH', body: { assigneeId: user?.id ?? null } })
    draw()
    toast(user ? `Assigned to ${user.name}` : 'Assignee removed')
    s.onChanged?.()
  } catch (error) { toastError(error, 'The assignment was not saved') }
}

const val = v => v === null || v === undefined || v === '' ? nothing : v
const overdue = a => a.due_at && !a.decided_at && new Date(a.due_at).getTime() < Date.now()
const actionLabel = { registered: 'Registered', routed: 'Routed', assigned: 'Assignment changed', 'move undone': 'Move undone' }

function activityEntry(ev) {
  const b = ev.before ?? {}
  const a = ev.after ?? {}
  const changes = []
  if (ev.action === 'registered') changes.push(html`Entered <strong>${a.step}</strong>`)
  if ('step' in a && 'step' in b && a.step !== b.step) changes.push(html`Step: <span class="before">${b.step}</span> → <strong>${a.step}</strong>${b.transition ? html` (“${b.transition}”)` : nothing}`)
  if ('assignee' in a) changes.push(html`Assignee: <span class="before">${b.assignee ?? 'nobody'}</span> → <strong>${a.assignee ?? 'nobody'}</strong>`)
  return html`<c2-timeline-item label=${`${actionLabel[ev.action] ?? ev.action} by ${ev.actor ?? 'system'}`} datetime=${ev.at} tone=${ev.action === 'routed' ? 'primary' : 'neutral'}>
    <c2-relative-time slot="timestamp" date=${ev.at}></c2-relative-time>
    <div class="activity-body">${changes.map(c => html`<div>${c}</div>`)}${ev.note ? html`<div class="muted">Reason: ${ev.note}</div>` : nothing}</div>
  </c2-timeline-item>`
}

function body(s) {
  if (s.error) return errorPanel(s.error, load, { href: '/queue', label: 'Back to the queue' })
  const a = s.app
  if (!a) return html`<div class="drawer-loading" aria-busy="true"><c2-skeleton variant="text" lines="2" label="Loading the application"></c2-skeleton><c2-skeleton style="height:160px"></c2-skeleton><c2-skeleton variant="text" lines="4"></c2-skeleton></div>`
  const section = s.handbook?.published ? sectionOf(s.handbook.published, a.handbookSection) : null
  if (!s.settled) return html`<div class="drawer-loading" aria-busy="true"><c2-skeleton variant="text" lines="2" label="Loading the application"></c2-skeleton><c2-skeleton style="height:160px"></c2-skeleton><c2-skeleton variant="text" lines="4"></c2-skeleton></div>`
  return html`
    <div class="drawer-status row">
      <c2-badge tone="primary" data-testid="drawer-step">${a.step_label}</c2-badge>
      ${a.decided_at ? html`<c2-status-light tone=${a.decision === 'refused' ? 'danger' : 'success'}>${a.decision === 'refused' ? 'Refused' : 'Approved'}</c2-status-light>`
        : overdue(a) ? html`<c2-status-light tone="danger">Overdue</c2-status-light>` : html`<c2-status-light tone="success">On time</c2-status-light>`}
      <span class="reference mono" id="drawer-ref">${a.reference}</span>
      <c2-copy-button value=${a.reference} reveal="always" label="Copy reference" copied-label="Reference copied" data-testid="copy-reference"></c2-copy-button>
    </div>
    <c2-tabs aria-label="Application sections" selected-tab=${s.tab} @selection-change=${e => { s.tab = e.detail?.value ?? s.tab; if (!s.seen.has(s.tab)) { s.seen.add(s.tab); draw() } }}>
      <c2-tab for="tab-details">Details</c2-tab>
      <c2-tab for="tab-documents">Documents</c2-tab>
      <c2-tab for="tab-handbook">Handbook</c2-tab>
      <c2-tab for="tab-activity">Activity</c2-tab>
      <div id="tab-details">
        <c2-description-list>
          <c2-description-item label="Applicant" empty-text="—"><span dir="auto">${val(a.applicant_name)}</span></c2-description-item>
          <c2-description-item label="Email" empty-text="Not given">${val(a.applicant_email)}</c2-description-item>
          <c2-description-item label="Phone" empty-text="Not given">${val(a.applicant_phone)}</c2-description-item>
          <c2-description-item label="Permit type"><span dir="auto">${a.permit_type}</span> <c2-link-button href=${`/routing/${a.permit_type_id}`} data-testid="open-routing">Open its routing</c2-link-button></c2-description-item>
          <c2-description-item label="Property address"><span dir="auto">${[a.address?.line1, a.address?.line2, [a.address?.postalCode, a.address?.city].filter(Boolean).join(' '), a.address?.country].filter(Boolean).join(', ')}</span></c2-description-item>
          <c2-description-item label="District" empty-text="—">${val(a.district)}</c2-description-item>
          <c2-description-item label="Received"><c2-format-date date=${a.received_at} date-style="long" time-style="short"></c2-format-date></c2-description-item>
          <c2-description-item label="Due" empty-text="No target">${a.due_at ? html`<c2-format-date date=${a.due_at} date-style="long"></c2-format-date>` : nothing}</c2-description-item>
          <c2-description-item label="Paper form dated" empty-text="—">${a.paper_date ? html`<c2-format-date date=${a.paper_date + 'T12:00:00'} date-style="long"></c2-format-date>` : nothing}</c2-description-item>
          <c2-description-item label="Declared value" empty-text="Not declared">${a.project_value_cents === null || a.project_value_cents === undefined ? nothing : html`<c2-format-number type="currency" currency="EUR" value=${a.project_value_cents / 100} data-testid="drawer-value"></c2-format-number>`}</c2-description-item>
          <c2-description-item label="Description" empty-text="No description" style="--c2-description-item--grid-column: 1 / -1">${a.description ? html`<c2-truncate expandable style="--c2-truncate__content--line-clamp: 4"><span class="pre" dir="auto">${a.description}</span></c2-truncate>` : nothing}</c2-description-item>
          ${a.refusal_reason ? html`<c2-description-item label="Refusal reason" style="--c2-description-item--grid-column: 1 / -1"><span class="pre">${a.refusal_reason}</span></c2-description-item>` : nothing}
        </c2-description-list>
        <div class="assignee">
          <c2-form-field label="Assignee" hint=${a.assignee ? `Currently ${a.assignee}` : 'Nobody is assigned yet'}>
            <c2-autocomplete placeholder="Type a reviewer’s name" label-field="name" description-field="email" item-key="id" min-query-length="0" show-empty ?disabled=${!session.isReviewer}
              .dataSource=${(q, signal) => api(`/api/reviewers?q=${encodeURIComponent(q)}`, { signal })}
              @suggestion-select=${e => assign(e.detail.item ?? e.detail.suggestion)} data-testid="assignee"></c2-autocomplete>
          </c2-form-field>
        </div>
      </div>
      <div id="tab-documents">
        ${a.checklist.length ? html`<div class="stack" role="group" aria-label="Document checklist">${a.checklist.map(d => html`<c2-checkbox ?checked=${d.checked} ?disabled=${!session.isReviewer} @change=${e => toggleDoc(d, e.target.checked)} data-testid="doc-check">${d.name}</c2-checkbox>`)}</div>`
          : html`<c2-status-panel heading="No required documents" description="This permit type has no required documents." heading-level="3"></c2-status-panel>`}
      </div>
      <div id="tab-handbook">
        ${!s.seen.has('tab-handbook') ? nothing : s.handbookError ? errorPanel(s.handbookError, () => loadHandbook(s), { href: `/handbook/${a.permit_type_id}`, label: 'Open the handbook' })
          : !s.handbook ? html`<c2-skeleton variant="text" lines="6" label="Loading the handbook"></c2-skeleton>`
          : !s.handbook.published ? html`<c2-status-panel heading="No published handbook" description="The handbook of this permit type is not published yet." heading-level="3"></c2-status-panel>`
          : html`<div class="handbook-section" data-testid="drawer-handbook">
              <p class="muted">Section for the step “${a.step_label}”${a.handbookSection ? '' : ' (no section linked: the whole handbook is shown)'}.</p>
              <c2-markdown .value=${section ?? s.handbook.published}></c2-markdown>
              <c2-link-button href=${`/handbook/${a.permit_type_id}${a.handbookSection ? `#${a.handbookSection}` : ''}`}>Open the full handbook</c2-link-button>
            </div>`}
      </div>
      <div id="tab-activity">
        ${s.seen.has('tab-activity') ? html`<c2-timeline aria-label="Activity history" data-testid="activity">${a.activity.map(activityEntry)}</c2-timeline>` : nothing}
      </div>
    </c2-tabs>`
}

function footer(s) {
  const a = s.app
  if (!a) return s.error ? nothing : html`<c2-skeleton style="height: 36px; width: 220px; border-radius: 18px" label="Loading the routing actions"></c2-skeleton>`
  if (!session.isReviewer) return html`<span class="muted">Only reviewers can route applications.</span>`
  if (!a.transitions.length) return html`<span class="muted">${a.decided_at ? 'This application is decided.' : s.moving ? 'Moving…' : 'No transition leaves this step.'}</span>`
  return html`<div class="row drawer-actions" role="group" aria-label="Routing actions">
    ${a.transitions.map(t => html`<c2-button ?disabled=${s.moving} ?running=${s.moving} class=${t.refusal ? 'danger' : ''} @click=${() => route(t)} data-testid="route-action" title=${`${t.label} → ${t.targetLabel}`}>${t.label} → ${t.targetLabel}</c2-button>`)}
  </div>`
}

function draw() {
  if (!host) return
  const s = state
  if (!s) { render(nothing, host); return }
  render(html`
    <c2-sheet side="right" label=${s.app ? `Application ${s.app.reference}` : 'Application'} class="app-drawer" data-testid="drawer"
      @close=${() => { if (state === s && !s.closing) { state = null; render(nothing, host); s.onClose?.() } }}>
      <div slot="title" class="drawer-title">
        ${s.app ? html`<c2-truncate style="--c2-truncate__content--line-clamp: 2"><span dir="auto">${s.app.reference} · ${s.app.applicant_name}</span><c2-tooltip placement="bottom-start" data-testid="drawer-title-tooltip">${s.app.applicant_name}</c2-tooltip></c2-truncate>` : html`<c2-skeleton variant="text" style="width: 240px; height: 1.45em"></c2-skeleton>`}
      </div>
      ${body(s)}
      <div slot="footer" class="drawer-footer">${footer(s)}<c2-toast-region inline label="Drawer notifications" max-visible="2" data-testid="drawer-toasts"></c2-toast-region></div>
    </c2-sheet>
    <c2-confirm-dialog id="refusal-dialog" heading="Refuse the application" message="Give the reason for the refusal. The applicant receives it with the decision." confirm-label="Refuse" destructive>
      <c2-textarea slot="input" label="Reason for the refusal" help="Required. The applicant receives this reason." required rows="4"></c2-textarea>
    </c2-confirm-dialog>`, host)
}

window.addEventListener('application-changed', () => { if (state?.app) api(`/api/applications/${state.id}`).then(a => { if (state) { state.app = a; draw() } }).catch(() => {}) })
void session
