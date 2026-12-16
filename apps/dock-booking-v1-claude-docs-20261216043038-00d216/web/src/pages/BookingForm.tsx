// Request, create or edit a booking: one form at /bookings/new and /bookings/:id/edit.
import { loadCarriers, searchCarriers } from '../lib/carriers'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { DateTime } from 'luxon'
import { api, ApiError, qs, type Booking } from '../lib/api'
import { Page, recordProblem, useUnsavedGuard } from '../Frame'
import { useFmt, useMe } from '../lib/session'
import { ErrorState, LOAD, on, SkeletonRows, toast } from '../lib/ui'

type Values = { carrierId: number | null; carrierName: string; direction: string; loadType: string; start: string; duration: number | null; pallets: string; weight: string; weightUnit: string; containerNo: string; plate: string; po: string; description: string; notes: string; attributes: { key: string; value: string }[]; door: string }
const NAMES: Record<string, string> = { carrierId: 'Carrier', direction: 'Direction', loadType: 'Load type', start: 'Requested start', duration: 'Duration', pallets: 'Pallets', weight: 'Gross weight', containerNo: 'Container number', plate: 'Trailer plate', po: 'Purchase order', description: 'Load description', notes: 'Notes', attributes: 'Load attributes', door: 'Door' }
const ORDER = Object.keys(NAMES)

export default function BookingForm() {
  const { id } = useParams()
  const me = useMe()
  const editing = Boolean(id)
  const existing = useQuery({ queryKey: ['booking', Number(id)], queryFn: ({ signal }) => api<Booking>(`/bookings/${id}`, { signal }), enabled: editing })
  if (editing && existing.isPending) return <Page title="Edit booking" narrow><SkeletonRows rows={10} height={44} /></Page>
  if (editing && existing.error) return recordProblem(existing.error, `No booking with number ${id}`) ?? <Page title="Edit booking" narrow><ErrorState what="The booking" error={existing.error} retry={() => existing.refetch()} /></Page>
  if (editing && existing.data && !existing.data.can?.edit) {
    return (
      <Page title={`Edit ${existing.data.ref}`} narrow crumbs={[{ label: 'Bookings', href: '/bookings' }, { label: existing.data.ref, href: `/bookings/${id}` }, { label: 'Edit' }]}>
        <c2-status-panel status="warning" align="start" heading={`${existing.data.ref} can no longer be changed here`} description={me.user.role === 'carrier' ? 'Carriers change a booking while it is still a request. Ask the dock schedulers in the conversation of this booking.' : 'A completed booking is closed. Its history keeps what happened.'}>
          <div slot="actions" className="row gap-2"><c2-link-button href={`/bookings/${id}`}>Back to the booking</c2-link-button><c2-link-button href={`/messages/${id}`}>Open the conversation</c2-link-button></div>
        </c2-status-panel>
      </Page>
    )
  }
  return <Editor key={id ?? 'new'} booking={existing.data} />
}

function Editor({ booking }: { booking?: Booking }) {
  const me = useMe()
  const fmt = useFmt()
  const navigate = useNavigate()
  const client = useQueryClient()
  const [params] = useSearchParams()
  const scheduler = me.user.role === 'scheduler'
  useEffect(() => { if (scheduler) loadCarriers().catch(() => {}) }, [scheduler])
  const draftKey = `bayline:draft:${booking ? `edit:${booking.id}` : 'new'}`
  const clientKey = useRef(crypto.randomUUID())
  const toLocal = (iso: string) => DateTime.fromISO(iso).setZone(me.siteTz).toFormat("yyyy-MM-dd'T'HH:mm")
  const initial = useMemo<Values>(() => booking ? {
    carrierId: booking.carrierId, carrierName: booking.carrierName, direction: booking.direction, loadType: booking.loadType, start: toLocal(booking.startAt), duration: Math.round((Date.parse(booking.endAt) - Date.parse(booking.startAt)) / 1000),
    pallets: String(booking.pallets), weight: booking.weightKg === null ? '' : String(booking.weightKg), weightUnit: 'kg', containerNo: booking.containerNo ?? '', plate: booking.plate ?? '', po: booking.po ?? '', description: booking.description, notes: booking.notes ?? '',
    attributes: (booking.attributes ?? []).map(a => ({ key: a.name, value: a.value })), door: booking.door ? String(booking.door) : ''
  } : {
    carrierId: scheduler ? null : me.user.carrierId, carrierName: scheduler ? '' : me.user.carrierName ?? '', direction: 'inbound', loadType: '', start: params.get('start') ? toLocal(params.get('start')!) : '', duration: Number(params.get('duration') ?? 60) * 60,
    pallets: '', weight: '', weightUnit: 'kg', containerNo: '', plate: '', po: '', description: '', notes: '', attributes: [], door: params.get('door') ?? ''
  }, [booking?.id, booking?.version])
  // A draft kept on this device survives a sign-in after the session ended.
  const [values, setValues] = useState<Values>(() => { try { const saved = sessionStorage.getItem(draftKey); return saved ? { ...initial, ...JSON.parse(saved) } : initial } catch { return initial } })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [stale, setStale] = useState<{ by: string; current: Booking } | null>(null)
  const [version, setVersion] = useState(booking?.version)
  const dirty = JSON.stringify(values) !== JSON.stringify(initial)
  const [done, setDone] = useState(false)
  const release = useUnsavedGuard(dirty && !done, 'booking details')
  useEffect(() => { if (dirty) sessionStorage.setItem(draftKey, JSON.stringify(values)); else sessionStorage.removeItem(draftKey) }, [values, dirty])
  // The name last picked from the suggestions: typing anything else clears the chosen carrier.
  const picked = useRef<string | null>(null)
  const update = (patch: Partial<Values>) => { setValues(v => ({ ...v, ...patch })); setErrors(e => { const next = { ...e }; for (const key of Object.keys(patch)) delete next[key === 'carrierName' ? 'carrierId' : key]; return next }) }
  const fields = useRef<Record<string, HTMLElement | null>>({})
  const field = (name: string) => (element: HTMLElement | null) => { fields.current[name] = element }

  function validate(v: Values) {
    const e: Record<string, string> = {}
    if (!v.carrierId) e.carrierId = 'Choose the carrier company from the list.'
    if (!v.direction) e.direction = 'Choose inbound or outbound.'
    if (!v.loadType) e.loadType = 'Choose ambient, chilled or frozen.'
    if (!v.start) e.start = 'Enter the requested start as date and time in site time.'
    if (v.duration === null || Number.isNaN(v.duration)) e.duration = 'Enter the duration, for example 1h 30m. Allowed: 15 minutes to 12 hours.'
    else if (v.duration < 900 || v.duration > 43200) e.duration = `${Math.round(v.duration / 60)} minutes is outside the allowed range. A booking lasts 15 minutes to 12 hours.`
    if (v.pallets.trim() === '') e.pallets = 'Enter the pallet count; 0 for a collection of empties. Allowed: 0 to 9,999.'
    else if (!/^\d+$/.test(v.pallets.trim()) || Number(v.pallets) > 9999) e.pallets = `${v.pallets} is outside the allowed range. Pallets are whole numbers from 0 to 9,999.`
    if (v.weight.trim() !== '' && (Number.isNaN(Number(v.weight)) || Number(v.weight) < 0)) e.weight = 'Gross weight is a number of kilograms or tonnes, 0 or more.'
    if (v.containerNo && !/^[A-Z]{4} \d{6} \d$/.test(v.containerNo)) e.containerNo = `"${v.containerNo.trim()}" is incomplete. A container number is four letters, six digits and a check digit: MSKU 123456 7.`
    if (v.description.length > 200) e.description = 'Keep the description to 200 characters.'
    if (v.notes.length > 2000) e.notes = 'Keep the notes to 2,000 characters.'
    const seen = new Set<string>()
    for (const row of v.attributes) {
      const key = row.key.trim().toLowerCase()
      if (!key && row.value.trim()) e.attributes = 'Every attribute needs a name.'
      if (key && seen.has(key)) e.attributes = `"${row.key.trim()}" is used twice. Each attribute name is used once; change or remove one.`
      seen.add(key)
    }
    if (v.door && v.loadType && v.loadType !== 'ambient' && Number(v.door) > 4) e.door = `Door ${v.door} is an ambient door. ${LOAD[v.loadType]} loads go to doors 1–4.`
    return e
  }

  async function save() {
    if (saving) return
    const found = validate(values)
    setErrors(found)
    if (Object.keys(found).length) { setTimeout(() => summary.current?.focus(), 0); return }
    setSaving(true)
    const startAt = DateTime.fromISO(values.start, { zone: me.siteTz }).toUTC().toISO()
    const body = {
      carrierId: values.carrierId, direction: values.direction, loadType: values.loadType, startAt, durationMinutes: Math.round(values.duration! / 60), pallets: Number(values.pallets),
      weightKg: values.weight.trim() === '' ? null : Number(values.weight) * (values.weightUnit === 't' ? 1000 : 1), containerNo: values.containerNo || null, plate: values.plate.trim() || null, po: values.po.trim() || null,
      description: values.description, notes: values.notes, attributes: values.attributes.filter(a => a.key.trim()).map(a => ({ name: a.key.trim(), value: a.value })),
      door: values.door ? Number(values.door) : null, clientKey: booking ? null : clientKey.current, version
    }
    try {
      const saved = await api<Booking>(booking ? `/bookings/${booking.id}` : '/bookings', { method: booking ? 'PUT' : 'POST', body })
      setDone(true)
      sessionStorage.removeItem(draftKey)
      client.setQueryData(['booking', saved.id], saved)
      for (const key of ['bookings', 'overview', 'planner', 'conversations']) client.invalidateQueries({ queryKey: [key] })
      toast(booking ? `${saved.ref} saved.` : saved.status === 'requested' ? `${saved.ref} requested for ${fmt.dayWindow(saved.startAt, saved.endAt)}. The dock schedulers answer with a door.` : `${saved.ref} confirmed on door ${saved.door}, ${fmt.dayWindow(saved.startAt, saved.endAt)}.`, { variant: 'success' })
      release()
      setTimeout(() => navigate(params.get('returnTo')?.startsWith('/') ? params.get('returnTo')! : `/bookings/${saved.id}`), 0)
    } catch (error) {
      if (error instanceof ApiError && error.code === 'stale') { setStale({ by: error.data.changedBy ?? 'someone else', current: error.data.current }); setVersion(error.data.current.version) }
      else if (error instanceof ApiError && error.status === 422 && error.data.fields) { setErrors(error.data.fields); setTimeout(() => summary.current?.focus(), 0) }
      else if (error instanceof ApiError && (error.code === 'door-taken' || error.code === 'temperature-door')) setErrors({ door: error.message })
      else if (!(error instanceof ApiError && error.status === 401)) setErrors({ form: error instanceof Error ? error.message : 'Saving failed. Your values are kept; try again.' })
    } finally { setSaving(false) }
  }
  const discard = () => { setValues(initial); setErrors({}); sessionStorage.removeItem(draftKey) }
  const summary = useRef<HTMLElement>(null)
  const errorList = [...ORDER.filter(key => errors[key]).map(key => [key, errors[key]] as const), ...Object.entries(errors).filter(([key]) => !ORDER.includes(key))]
  const title = booking ? `Edit ${booking.ref}` : scheduler ? 'New booking' : 'Request a booking'
  const err = (name: string) => errors[name] ?? ''

  return (
    <Page title={title} narrow crumbs={[{ label: 'Bookings', href: '/bookings' }, ...(booking ? [{ label: booking.ref, href: `/bookings/${booking.id}` }] : []), { label: booking ? 'Edit' : 'New' }]}
      description={`All times are site time, ${me.siteTz}.`}>
      {stale && (
        <c2-banner variant="warning" heading={`${booking?.ref} was changed by ${stale.by} while you were editing`} message={`Your edit was not saved, and nothing of yours is lost: the form still holds your text. The current version has notes "${stale.current.notes || '—'}". Save again to apply your values on top of it, or discard to take the current version.`}>
          <span slot="actions" className="row gap-2"><c2-button className="quiet" onClick={() => { setStale(null); save() }}>Apply my values</c2-button><c2-button className="quiet" onClick={() => { client.invalidateQueries({ queryKey: ['booking', booking!.id] }); setStale(null); discard() }}>Take the current version</c2-button></span>
        </c2-banner>
      )}
      {errorList.length > 0 && (
        <c2-banner variant="error" callout ref={summary as any} tabIndex={-1} role="alert" heading={errorList.length === 1 ? 'One value needs your attention' : `${errorList.length} values need your attention`}>
          <ul className="error-list">
            {errorList.map(([key, message]) => <li key={key}><c2-link-button onClick={() => { const el = fields.current[key]; el?.scrollIntoView({ block: 'center' }); el?.focus() }}>{NAMES[key] ?? 'Saving'}</c2-link-button>: {message}</li>)}
          </ul>
        </c2-banner>
      )}
      <c2-form error-summary="none" validate-on="submit">
        <form className="col" noValidate onSubmit={event => { event.preventDefault(); save() }}>
          <c2-fieldset legend="Who and what">
            <div className="form-grid">
              <c2-form-field className="full" label="Carrier" necessity="required" error-text={err('carrierId')} hint={scheduler ? 'Type a few letters of the company name; accents and capitals do not matter.' : 'Your account books for this company only.'}>
                {scheduler ? (
                  <c2-autocomplete name="carrierId" placeholder="Search 640 carriers" label-field="name" description-field="city" min-query-length={1} max-results={30} debounce={0} value={values.carrierName}
                    dataSource={searchCarriers}
                    ref={on({ 'suggestion-select': e => { picked.current = e.detail.item.name; update({ carrierId: e.detail.item.id, carrierName: e.detail.item.name }) }, input: e => { if (e.target.value !== picked.current) { picked.current = null; update({ carrierId: null, carrierName: e.target.value }) } } }, { get current() { return fields.current.carrierId }, set current(el) { fields.current.carrierId = el } })} />
                ) : <c2-text-field name="carrierId" value={values.carrierName} readOnly ref={field('carrierId')} />}
              </c2-form-field>
              <c2-form-field label="Direction" necessity="required" error-text={err('direction')}>
                <c2-radio-group name="direction" orientation="horizontal" value={values.direction} aria-label="Direction" ref={on({ change: e => update({ direction: e.detail?.value ?? e.target.value }) }, { get current() { return fields.current.direction }, set current(el) { fields.current.direction = el } })}>
                  <c2-radio value="inbound">Inbound (delivery)</c2-radio><c2-radio value="outbound">Outbound (collection)</c2-radio>
                </c2-radio-group>
              </c2-form-field>
              <c2-form-field label="Load type" necessity="required" error-text={err('loadType')} hint="Chilled and frozen loads use doors 1–4.">
                <c2-select name="loadType" placeholder="Choose" value={values.loadType ? [values.loadType] : []} ref={on({ change: e => update({ loadType: e.target.value?.[0] ?? '' }) }, { get current() { return fields.current.loadType }, set current(el) { fields.current.loadType = el } })}>
                  {Object.entries(LOAD).map(([value, label]) => <c2-list-item key={value} value={value}>{label}</c2-list-item>)}
                </c2-select>
              </c2-form-field>
            </div>
          </c2-fieldset>
          <c2-fieldset legend="When">
            <div className="form-grid">
              <c2-form-field label="Requested start" necessity="required" error-text={err('start')} hint={`Site time, ${me.siteTz}.`}>
                <c2-date-time-picker name="start" value={values.start} time-zone={me.siteTz} step={900} ref={on({ change: e => update({ start: e.target.value }), input: e => update({ start: e.target.value }) }, { get current() { return fields.current.start }, set current(el) { fields.current.start = el } })} />
              </c2-form-field>
              <c2-form-field label="Duration" necessity="required" error-text={err('duration')} hint="Hours and minutes, like 1h 30m. From 15 minutes to 12 hours.">
                <c2-duration-input name="duration" value={values.duration} unit="m" largest-unit="h" smallest-unit="m" placeholder="1h 30m" ref={on({ change: e => update({ duration: e.target.value }), input: e => update({ duration: e.target.value }) }, { get current() { return fields.current.duration }, set current(el) { fields.current.duration = el } })} />
              </c2-form-field>
              {scheduler && !booking && (
                <c2-form-field className="full" label="Door" necessity="optional" error-text={err('door')} hint="Leave empty to file a request; with a door the booking is confirmed at once.">
                  <c2-select name="door" placeholder="No door yet" value={values.door ? [values.door] : []} ref={on({ change: e => update({ door: e.target.value?.[0] ?? '' }) }, { get current() { return fields.current.door }, set current(el) { fields.current.door = el } })}>
                    <c2-list-item value="">No door yet (request)</c2-list-item>
                    {Array.from({ length: 12 }, (_, i) => <c2-list-item key={i} value={String(i + 1)}>{`Door ${i + 1}${i < 4 ? ' · temperature-controlled' : ' · ambient'}`}</c2-list-item>)}
                  </c2-select>
                </c2-form-field>
              )}
            </div>
          </c2-fieldset>
          <c2-fieldset legend="Load">
            <div className="form-grid">
              <c2-form-field label="Pallets" necessity="required" error-text={err('pallets')} hint="0 to 9,999.">
                <c2-number-input name="pallets" value={values.pallets} min={0} max={9999} step="1" ref={on({ input: e => update({ pallets: e.target.value }) }, { get current() { return fields.current.pallets }, set current(el) { fields.current.pallets = el } })} />
              </c2-form-field>
              <c2-form-field label="Gross weight" necessity="optional" error-text={err('weight')}>
                <c2-unit-input name="weight" value={values.weight} min={0} step="any" units={[{ value: 'kg', label: 'kg' }, { value: 't', label: 't' }]} unit={values.weightUnit} unit-label="Weight unit" hide-steppers
                  ref={on({ input: e => update({ weight: e.target.value }), 'unit-change': e => update({ weightUnit: e.detail?.unit?.value ?? e.detail?.unit ?? e.target.unit }) }, { get current() { return fields.current.weight }, set current(el) { fields.current.weight = el } })} />
              </c2-form-field>
              <c2-form-field label="Container number" necessity="optional" error-text={err('containerNo')}>
                <span slot="label-action"><c2-toggletip label="What the container number expects">Four owner letters, six digits and one check digit, as painted on the container door: MSKU 123456 7. Letters are set in capitals for you.</c2-toggletip></span>
                <c2-mask-input name="containerNo" mask="AAAA 999999 9" include-literals value={values.containerNo} placeholder="MSKU 123456 7" ref={on({ input: e => update({ containerNo: e.target.value }), change: e => { const v = e.target.value; update({ containerNo: v }); if (v && !/^[A-Z]{4} \d{6} \d$/.test(v)) setErrors(x => ({ ...x, containerNo: `"${String(v).trim()}" is incomplete. A container number is four letters, six digits and a check digit: MSKU 123456 7.` })) } }, { get current() { return fields.current.containerNo }, set current(el) { fields.current.containerNo = el } })} />
              </c2-form-field>
              <c2-form-field label="Trailer plate" necessity="optional" error-text={err('plate')}>
                <c2-text-field name="plate" value={values.plate} maxLength={20} ref={on({ input: e => update({ plate: e.target.value.toUpperCase() }) }, { get current() { return fields.current.plate }, set current(el) { fields.current.plate = el } })} />
              </c2-form-field>
              <c2-form-field className="full" label="Purchase order" necessity="optional" error-text={err('po')}>
                <c2-text-field name="po" value={values.po} maxLength={60} ref={on({ input: e => update({ po: e.target.value }) }, { get current() { return fields.current.po }, set current(el) { fields.current.po = el } })} />
              </c2-form-field>
              <c2-form-field className="full" label="Load description" necessity="optional" counter error-text={err('description')} hint="What is on the truck, for whom: Frozen pierogi, 33 pallets, Biedronka promo week.">
                <c2-textarea name="description" rows={2} maxLength={200} value={values.description} ref={on({ input: e => update({ description: e.target.value }) }, { get current() { return fields.current.description }, set current(el) { fields.current.description = el } })} />
              </c2-form-field>
              <c2-form-field className="full" label="Notes for the dock" necessity="optional" counter error-text={err('notes')}>
                <c2-textarea name="notes" rows={3} maxLength={2000} value={values.notes} ref={on({ input: e => update({ notes: e.target.value }) }, { get current() { return fields.current.notes }, set current(el) { fields.current.notes = el } })} />
              </c2-form-field>
            </div>
          </c2-fieldset>
          <c2-fieldset legend="Load attributes" description="Free name and value pairs, such as seal number, set temperature or ADR class. Each name once." error-text={err('attributes')}>
            <c2-key-value-editor name="attributes" label="Load attributes" key-label="Name" value-label="Value" key-placeholder="Seal number" value-placeholder="PL-0098831" add-label="Add attribute" duplicate-message="This name is already used. Each attribute name is used once." entries={values.attributes}
              ref={on({ input: e => update({ attributes: (e.target.entries ?? []).map((x: any) => ({ key: x.key, value: x.value })) }), change: e => update({ attributes: (e.target.entries ?? []).map((x: any) => ({ key: x.key, value: x.value })) }) }, { get current() { return fields.current.attributes }, set current(el) { fields.current.attributes = el } })} />
          </c2-fieldset>
          {errors.form && <c2-banner variant="error" message={errors.form} />}
          <div className="row gap-2 form-actions">
            <c2-button type="submit" running={saving} disabled={saving}>{booking ? 'Save booking' : scheduler ? (values.door ? 'Create and confirm' : 'Create request') : 'Send request'}</c2-button>
            {dirty ? (
              <c2-popconfirm heading="Discard what you entered?" confirm-label="Discard" cancel-label="Keep editing" placement="top" ref={on({ confirm: () => { discard(); release(); setTimeout(() => navigate(booking ? `/bookings/${booking.id}` : '/bookings'), 0) } })}>
                <c2-button slot="trigger" className="quiet">Cancel</c2-button>
                The form goes back to what was saved. This cannot be undone.
              </c2-popconfirm>
            ) : <c2-button className="quiet" onClick={() => navigate(booking ? `/bookings/${booking.id}` : '/bookings')}>Cancel</c2-button>}
          </div>
        </form>
      </c2-form>
      <c2-save-bar open={dirty && !done} saving={saving} save-label={booking ? 'Save booking' : 'Send'} discard-label="Discard" ref={on({ save: () => save(), discard })}>
        <span slot="message">Unsaved changes to {booking ? booking.ref : 'this booking'}</span>
      </c2-save-bar>
    </Page>
  )
}
