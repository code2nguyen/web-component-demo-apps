// Settings: locale and per-event email/inbox choices (c2-choice-matrix), saved with a c2-save-bar.
import '@c2n/components/page-header'
import '@c2n/components/form'
import '@c2n/components/form-field'
import '@c2n/components/select'
import '@c2n/components/list-item'
import '@c2n/components/choice-matrix'
import '@c2n/components/save-bar'
import '@c2n/components/card'
import '@c2n/components/format-date'
import '@c2n/components/format-number'
import '@c2n/components/button'
import { html, render, nothing } from 'lit-html'
import { api } from '../lib/api.js'
import { session } from '../lib/session.js'
import { LOCALES, setLocale } from '../lib/i18n.js'
import { toast, toastError, guardUnsaved } from '../lib/ui.js'

const EVENTS = [
  { value: 'publication', label: 'A routing version or a handbook is published' },
  { value: 'assignment', label: 'An application is assigned to me' }
]
const CHANNELS = [{ value: 'email', label: 'Email' }, { value: 'inbox', label: 'In-app inbox' }]

const toMatrix = notify => Object.fromEntries(EVENTS.map(e => [e.value, CHANNELS.map(c => c.value).filter(c => (notify?.[e.value] ?? { email: true, inbox: true })[c])]))
const fromMatrix = value => Object.fromEntries(EVENTS.map(e => [e.value, Object.fromEntries(CHANNELS.map(c => [c.value, (value?.[e.value] ?? []).includes(c.value)]))]))

export default function settingsView(root) {
  const saved = () => ({ locale: session.user.locale ?? 'en', notify: toMatrix(session.user.notify) })
  let draft = saved()
  let saving = false
  let destroyed = false
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
  const dirty = () => !same(draft, saved())
  const removeGuard = guardUnsaved(dirty, 'your settings')
  document.title = 'Settings – Permit routing studio'

  async function save() {
    if (saving || !dirty()) return
    saving = true
    draw()
    try {
      const r = await api('/api/me/preferences', { method: 'PATCH', body: { locale: draft.locale, notify: fromMatrix(draft.notify) } })
      setLocale(r.user.locale)
      session.setUser(r.user)
      draft = saved()
      toast('Settings saved. Dates and amounts now follow your language.', { heading: 'Saved' })
    } catch (error) { toastError(error, 'Your settings were not saved') } finally { saving = false; draw() }
  }
  function discard() {
    draft = saved()
    draw()
    root.querySelector('c2-select')?.focus?.()
  }

  const sample = new Date(Date.UTC(2026, 1, 28, 14, 30))
  function draw() {
    if (destroyed) return
    render(html`<c2-page-header>
        <h1>Settings</h1>
        <p slot="description" class="muted">Your language and the notifications you receive. Saved to your account, on every device.</p>
      </c2-page-header>
      <div class="settings-cards">
        <c2-card>
          <h2 slot="header">Language and formats</h2>
          <c2-form-field label="Language" hint="Dates, numbers and amounts follow this language.">
            <c2-select name="locale" .value=${[draft.locale]} @change=${e => { draft = { ...draft, locale: e.target.selectedValue || draft.locale }; draw() }} data-testid="locale-select">
              ${LOCALES.map(l => html`<c2-list-item value=${l.value} lang=${l.value}>${l.label}</c2-list-item>`)}
            </c2-select>
          </c2-form-field>
          <p class="muted small" data-testid="format-sample">Example with the saved language:
            <c2-format-date .date=${sample} date-style="long"></c2-format-date> ·
            <c2-format-number .value=${4800000000} type="currency" currency="EUR"></c2-format-number>
          </p>
        </c2-card>
        <c2-card>
          <h2 slot="header">Notifications</h2>
          <c2-form-field label="Which events reach you, and where" hint="Unchecking both channels of an event turns it off.">
            <c2-choice-matrix type="checkbox" row-header="Event" .rows=${EVENTS} .columns=${CHANNELS} .value=${draft.notify}
              @change=${e => { draft = { ...draft, notify: e.detail?.value ?? e.target.value }; draw() }} data-testid="notify-matrix"></c2-choice-matrix>
          </c2-form-field>
        </c2-card>
      </div>
      <c2-save-bar .open=${dirty()} .saving=${saving} warn-on-leave shortcut @save=${save} @discard=${discard} data-testid="save-bar"></c2-save-bar>`, root)
  }
  draw()
  return () => { destroyed = true; removeGuard(); render(nothing, root) }
}
