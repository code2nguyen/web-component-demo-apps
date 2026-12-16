// Regional format, clock, color scheme and email choices. Choices apply at once; the save bar keeps them.
import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { Page, useUnsavedGuard } from '../Frame'
import { useFmt, useMe, useSetMe, type Settings as S } from '../lib/session'
import { on, toast, toastError } from '../lib/ui'

const LOCALES: [string, string][] = [['en-GB', 'English (United Kingdom)'], ['en-US', 'English (United States)'], ['nl-NL', 'Dutch (Netherlands)'], ['de-DE', 'German (Germany)'], ['pl-PL', 'Polish (Poland)'], ['tr-TR', 'Turkish (Türkiye)'], ['fr-FR', 'French (France)']]

export default function Settings() {
  const me = useMe()
  const fmt = useFmt()
  const setMe = useSetMe()
  const client = useQueryClient()
  const [saved, setSaved] = useState<S>(me.settings)
  const [saving, setSaving] = useState(false)
  const draft = me.settings
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved)
  useUnsavedGuard(dirty, 'settings')
  // Leaving without saving puts the saved choices back.
  useEffect(() => () => { client.invalidateQueries({ queryKey: ['me'] }) }, [client])
  const change = (patch: Partial<S>) => setMe({ settings: { ...draft, ...patch } })
  async function save() {
    setSaving(true)
    try { const next = await api<S>('/settings', { method: 'PUT', body: draft }); setSaved(next); setMe({ settings: next }); toast('Settings saved. They apply on every device you sign in on.', { variant: 'success' }) } catch (error) { toastError(error) } finally { setSaving(false) }
  }
  const scheduler = me.user.role === 'scheduler'
  const emails: [keyof S['emails'], string, string][] = scheduler
    ? [['requested', 'New request', 'A carrier asks for a slot.']]
    : [['confirmed', 'Booking confirmed', 'The site gives your request a door and a time.'], ['declined', 'Request declined', 'The site declines a request, with its reason.'], ['moved', 'Booking moved', 'The site changes the time or the door.']]
  const sample = new Date('2026-12-16T13:05:00Z')
  return (
    <Page title="Settings" narrow description="How Bayline shows numbers, dates and times to you, and which emails it sends you.">
      <c2-card>
        <h2 slot="header">Regional format</h2>
        <div className="col gap-4">
          <c2-form-field label="Numbers and dates" hint={`Example: ${fmt.money(1204875.5)} · ${fmt.dayLong(sample)}`}>
            <c2-select aria-label="Regional format" value={[draft.locale]} ref={on({ change: e => e.target.value?.[0] && change({ locale: e.target.value[0] }) })}>
              {LOCALES.map(([value, label]) => <c2-list-item key={value} value={value}>{label}</c2-list-item>)}
            </c2-select>
          </c2-form-field>
          <c2-form-field label="Clock" hint={`Site time is ${me.siteTz}. Example: ${fmt.window(sample.toISOString(), new Date(sample.getTime() + 5400000).toISOString())}`}>
            <c2-radio-group aria-label="Clock" orientation="horizontal" value={draft.hour12 ? '12' : '24'} ref={on({ change: e => change({ hour12: (e.detail?.value ?? e.target.value) === '12' }) })}>
              <c2-radio value="24">24-hour (14:05)</c2-radio><c2-radio value="12">12-hour (2:05 pm)</c2-radio>
            </c2-radio-group>
          </c2-form-field>
        </div>
      </c2-card>
      <c2-card>
        <h2 slot="header">Color scheme</h2>
        <div className="row gap-3 wrap">
          <c2-theme-select manual show-label menu="always" value={draft.scheme} modes={['system', 'light', 'dark']} ref={on({ 'theme-change': e => { const v = e.detail?.value ?? e.detail?.mode?.value ?? e.target.value; if (v) change({ scheme: v }) } })} />
          <span className="muted small">Dark is meant for the gatehouse and the night shift. "System" follows this device.</span>
        </div>
      </c2-card>
      <c2-card>
        <h2 slot="header">Emails</h2>
        <div className="col gap-3">
          <p className="muted">The inbox in Bayline always gets every event. Email is extra.</p>
          {emails.map(([key, label, description]) => (
            <c2-switch key={key} checked={draft.emails[key]} ref={on({ change: e => change({ emails: { ...draft.emails, [key]: e.target.checked } }) })}>{label}<span slot="description">{description}</span></c2-switch>
          ))}
        </div>
      </c2-card>
      <div style={{ height: 64 }} />
      <c2-save-bar open={dirty} saving={saving} save-label="Save settings" discard-label="Discard" ref={on({ save, discard: () => setMe({ settings: saved }) })}><span slot="message">Unsaved settings: shown now, not kept yet</span></c2-save-bar>
    </Page>
  )
}
