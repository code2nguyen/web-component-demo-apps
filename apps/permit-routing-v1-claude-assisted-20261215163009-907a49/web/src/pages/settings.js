// Settings: locale and the notification channels per event (c2-choice-matrix), saved with a c2-save-bar that warns
// before leaving. Saving updates the shared store, so dates and amounts reformat at once on every screen.
import '@c2n/components/page-header'
import '@c2n/components/form'
import '@c2n/components/form-field'
import '@c2n/components/select'
import '@c2n/components/list-item'
import '@c2n/components/choice-matrix'
import '@c2n/components/save-bar'
import '@c2n/components/card'
import '@c2n/components/description-list'
import '@c2n/components/description-list/description-item'
import { html } from 'lit'
import { AppElement, store, toast, confirmDialog, router } from '../lib/app.js'
import { api } from '../lib/api.js'

const locales = [
  { value: 'en', label: 'English' },
  { value: 'fr', label: 'Français (French)' },
  { value: 'vi', label: 'Tiếng Việt (Vietnamese)' },
  { value: 'ja', label: '日本語 (Japanese)' }
]
const rows = [
  { value: 'publication', label: 'Routing or handbook published', description: 'A designer published a new routing version or handbook.' },
  { value: 'assignment', label: 'Application assigned to me', description: 'Someone made you the assignee of an application.' }
]
const columns = [{ value: 'email', label: 'Email' }, { value: 'inbox', label: 'Inbox' }]

class Settings extends AppElement {
  static properties = { draft: { state: true }, saving: { state: true } }
  constructor() {
    super()
    this.draft = null; this.saving = false
    this.guard = async () => {
      if (!this.dirty) return true
      const leave = await confirmDialog({ heading: 'Leave without saving your settings?', message: 'Your changes to the language and notifications are not saved.', confirmLabel: 'Discard and leave', cancelLabel: 'Stay', destructive: true })
      if (leave) this.discard()
      return leave
    }
  }
  connectedCallback() { super.connectedCallback(); router.guards.add(this.guard) }
  disconnectedCallback() { super.disconnectedCallback(); router.guards.delete(this.guard) }

  get saved() { const me = store.me; return { locale: me.locale, notify: { publication: [...(me.notify?.publication ?? [])], assignment: [...(me.notify?.assignment ?? [])] } } }
  get current() { return this.draft ?? this.saved }
  get dirty() {
    if (!this.draft) return false
    const norm = v => JSON.stringify({ locale: v.locale, notify: { publication: [...v.notify.publication].sort(), assignment: [...v.notify.assignment].sort() } })
    return norm(this.draft) !== norm(this.saved)
  }

  set(patch) { this.draft = { ...this.current, ...patch } }
  discard() { this.draft = null }

  async save() {
    if (this.saving || !this.dirty) return
    this.saving = true
    try {
      const saved = await api('/api/me/preferences', { method: 'PUT', body: this.draft })
      store.setMe({ ...store.me, ...saved })
      this.draft = null
      toast({ variant: 'success', message: 'Settings saved. Dates and amounts now follow your language.' })
    } catch (error) {
      toast({ variant: 'error', heading: 'Settings were not saved', message: error.message })
    } finally { this.saving = false }
  }

  render() {
    const c = this.current
    const sample = new Date('2026-02-28T15:30:00Z')
    const fmt = new Intl.DateTimeFormat(c.locale, { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Paris' })
    const money = new Intl.NumberFormat(c.locale, { style: 'currency', currency: 'EUR' })
    return html`<div class="page narrow">
      <c2-page-header><h1>Settings</h1><span slot="description">Your language and the notifications you receive. They follow you on every device.</span></c2-page-header>
      <c2-card>
        <h2 slot="header">Language and formats</h2>
        <div class="stack">
          <c2-form-field label="Language" hint="Dates, numbers and amounts follow this language.">
            <c2-select name="locale" aria-label="Language" .value=${[c.locale]} @change=${e => this.set({ locale: [].concat(e.target.value)[0] || 'en' })}>
              ${locales.map(l => html`<c2-list-item value=${l.value} label=${l.label}>${l.label}</c2-list-item>`)}
            </c2-select>
          </c2-form-field>
          <c2-description-list class="preview" aria-label="Preview of the formats">
            <c2-description-item label="Date preview">${fmt.format(sample)}</c2-description-item>
            <c2-description-item label="Amount preview">${money.format(4800000000)}</c2-description-item>
          </c2-description-list>
        </div>
      </c2-card>
      <c2-card>
        <h2 slot="header">Notifications</h2>
        <c2-form-field label="Which events reach you, and where" hint="The inbox is the bell in the top bar.">
          <c2-choice-matrix name="notify" row-header="Event" .rows=${rows} .columns=${columns} .value=${c.notify}
            @change=${e => this.set({ notify: { publication: [...(e.target.value.publication ?? [])], assignment: [...(e.target.value.assignment ?? [])] } })}></c2-choice-matrix>
        </c2-form-field>
      </c2-card>
      <c2-save-bar ?open=${this.dirty} ?saving=${this.saving} warn-on-leave shortcut save-label="Save settings" @save=${() => this.save()} @discard=${() => this.discard()}>
        <span slot="message">Unsaved settings</span>
      </c2-save-bar>
    </div>`
  }
}
customElements.define('app-settings', Settings)
