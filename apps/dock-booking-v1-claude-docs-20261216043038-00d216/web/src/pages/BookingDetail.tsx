// One booking: facts, status and the next actions for the role, load attributes, dock checklist and history.
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { DateTime } from 'luxon'
import { MoreHorizontal } from 'lucide-react'
import { api, ApiError, qs, type Booking } from '../lib/api'
import { Page, PRIMARY, recordProblem, usePhone } from '../Frame'
import { useLive } from '../lib/live'
import { useFmt, useMe } from '../lib/session'
import { Ago, Cold, confirm, Copyable, Cut, Door, ErrorState, LOAD, Money, Num, on, SkeletonRows, Status, toast, toastError, Window, DayOf } from '../lib/ui'

type History = { id: number; actorName: string; kind: string; summary: string; oldValue: string | null; newValue: string | null; createdAt: string }

export default function BookingDetail() {
  const { id } = useParams()
  const bookingId = Number(id)
  const me = useMe()
  const fmt = useFmt()
  const phone = usePhone()
  const navigate = useNavigate()
  const client = useQueryClient()
  const query = useQuery({ queryKey: ['booking', bookingId], queryFn: ({ signal }) => api<Booking>(`/bookings/${id}`, { signal }) })
  const history = useQuery({ queryKey: ['history', bookingId], queryFn: ({ signal }) => api<History[]>(`/bookings/${id}/history`, { signal }), enabled: query.isSuccess })
  const [busy, setBusy] = useState('')
  const [dialog, setDialog] = useState<'confirm' | 'decline' | null>(null)
  const [changedBy, setChangedBy] = useState('')
  const acting = useRef(false)
  useLive(event => { if (event.type === 'booking' && event.bookingId === bookingId && event.by && event.by !== me.user.name && !acting.current) setChangedBy(event.by) })
  useEffect(() => { setChangedBy(''); setDialog(null) }, [bookingId])

  if (query.isPending) return <Page title="Booking" crumbs={[{ label: 'Bookings', href: '/bookings' }, { label: 'Booking' }]}><SkeletonRows rows={10} height={40} /></Page>
  if (query.error && !query.data) return recordProblem(query.error, /^\d+$/.test(id ?? '') ? `No booking with number ${id}` : `No booking ${id}`) ?? <Page title="Booking"><ErrorState what="The booking" error={query.error} retry={() => query.refetch()} /></Page>
  const b = query.data
  const can = b.can ?? {}
  const scheduler = me.user.role === 'scheduler'
  const done = (b.checklist ?? []).filter(item => item.done).length, total = b.checklist?.length ?? 0

  async function run(action: string, body: Record<string, unknown> = {}, success?: string) {
    if (acting.current) return false
    acting.current = true
    setBusy(action)
    try {
      const next = await api<Booking>(`/bookings/${bookingId}/${action}`, { body })
      client.setQueryData(['booking', bookingId], next)
      client.invalidateQueries({ queryKey: ['history', bookingId] })
      if (success) toast(success, { variant: 'success' })
      return true
    } catch (error) {
      if (error instanceof ApiError && error.data.current) client.invalidateQueries({ queryKey: ['booking', bookingId] })
      throw error
    } finally { acting.current = false; setBusy('') }
  }
  const act = (action: string, body: Record<string, unknown>, success: string) => run(action, body, success).catch(toastError)
  async function complete() {
    const open = total - done
    if (open > 0 && !(await confirm({ heading: `Complete ${b.ref} with ${open} checklist ${open === 1 ? 'item' : 'items'} open?`, message: `${open} of ${total} checklist items are not ticked. Completing records the time now and closes the booking.`, confirmLabel: 'Complete anyway', cancelLabel: 'Back to the checklist' }))) return
    act('complete', { force: true }, `${b.ref} completed.`)
  }
  async function cancel() {
    if (await confirm({ heading: `Cancel ${b.ref}?`, message: `${fmt.dayWindow(b.startAt, b.endAt)}, ${b.door ? `door ${b.door}` : 'no door yet'}. The ${scheduler ? 'carrier' : 'dock schedulers'} will be told. A cancelled booking cannot be reopened.`, confirmLabel: 'Cancel booking', destructive: true })) act('cancel', {}, `${b.ref} cancelled.`)
  }
  async function noShow() {
    if (await confirm({ heading: `Mark ${b.ref} as no-show?`, message: `The truck did not come for ${fmt.dayWindow(b.startAt, b.endAt)}. Door ${b.door} is released and the carrier is told.`, confirmLabel: 'Mark no-show', destructive: true })) act('no-show', {}, `${b.ref} marked no-show.`)
  }
  async function checklist(change: Record<string, unknown>) {
    try { const items = await api<Booking['checklist']>(`/bookings/${bookingId}/checklist`, { body: change }); client.setQueryData<Booking>(['booking', bookingId], old => (old ? { ...old, checklist: items } : old)); client.invalidateQueries({ queryKey: ['history', bookingId] }) }
    catch (error) { toastError(error); query.refetch() }
  }

  const primary = can.confirm ? <c2-button slot="actions" {...PRIMARY} onClick={() => setDialog('confirm')}>Confirm on a door</c2-button>
    : can.arrive ? <c2-button slot="actions" {...PRIMARY} running={busy === 'arrive'} onClick={() => act('arrive', {}, `${b.ref} arrived, checked in by ${me.user.name}.`)}>Mark arrived</c2-button>
    : can.toDoor ? <c2-button slot="actions" {...PRIMARY} running={busy === 'to-door'} onClick={() => act('to-door', {}, `${b.ref} sent to door ${b.door}.`)}>Send to door {b.door}</c2-button>
    : can.complete ? <c2-button slot="actions" {...PRIMARY} running={busy === 'complete'} onClick={complete}>Complete</c2-button> : null
  const menu: [string, string, boolean | undefined, boolean][] = [['conversation', `Conversation${b.messageCount ? ` (${b.messageCount})` : ''}`, phone, false], ['edit', 'Edit', phone && can.edit, false], ['decline', 'Decline request', can.decline, true], ['complete', 'Complete', can.complete && Boolean(can.toDoor), false], ['no-show', 'Mark no-show', can.noShow, true], ['cancel', 'Cancel booking', can.cancel, true]]

  return (
    <Page title={b.ref} crumbs={[{ label: 'Bookings', href: '/bookings' }, { label: b.ref }]} suffix={<><Status status={b.status} /><Cold load={b.loadType} /></>}
      description={<><DayOf at={b.startAt} /> <Window start={b.startAt} end={b.endAt} /> · {b.door ? `Door ${b.door}` : 'No door yet'} · {b.carrierName} · site time {me.siteTz}</>}
      actions={<>
        {!phone && primary}
        {!phone && <c2-button slot="actions" className="quiet" onClick={() => navigate(`/messages/${b.id}`)}>Conversation{b.messageCount ? ` (${b.messageCount})` : ''}</c2-button>}
        {!phone && can.edit && <c2-button slot="actions" className="quiet" onClick={() => navigate(`/bookings/${b.id}/edit`)}>Edit</c2-button>}
        {menu.some(m => m[2]) && (
          <c2-menu slot="actions" className="more-menu" placement="bottom-end" ref={on({ 'menu-select': e => { const v = e.detail.value; if (v === 'conversation') navigate(`/messages/${b.id}`); else if (v === 'edit') navigate(`/bookings/${b.id}/edit`); else if (v === 'decline') setDialog('decline'); else if (v === 'cancel') cancel(); else if (v === 'no-show') noShow(); else if (v === 'complete') complete() } })}>
            <c2-icon-button slot="trigger" aria-label="More actions"><MoreHorizontal size={18} /><c2-tooltip>More actions</c2-tooltip></c2-icon-button>
            {menu.filter(m => m[2]).map(([value, label, , destructive]) => <c2-menu-item key={value} value={value} destructive={destructive}>{label}</c2-menu-item>)}
          </c2-menu>
        )}
      </>}>
      {changedBy && (
        <c2-banner variant="warning" heading={`${changedBy} changed this booking while you had it open`} message="What you see below is the current version.">
          <c2-button slot="actions" className="quiet" onClick={() => { setChangedBy(''); query.refetch(); history.refetch() }}>Got it</c2-button>
        </c2-banner>
      )}
      {b.status === 'declined' && <c2-banner variant="neutral" heading="Declined by the site" message={b.declineReason ?? ''} />}
      {b.charge && <c2-banner variant="neutral" heading={`Detention: ${fmt.money(b.charge.amount)}`} message={`${b.charge.hoursOver} started ${b.charge.hoursOver === 1 ? 'hour' : 'hours'} beyond the two hours of free time, at 60.00 euro each. ${b.charge.settledAt ? 'Settled.' : 'Outstanding.'}`} />}
      <div className="two-col">
        <div className="col gap-5">
          <section className="section">
            <h2>Booking</h2>
            <c2-description-list>
              <c2-description-item label="Window"><DayOf at={b.startAt} /> <Window start={b.startAt} end={b.endAt} /></c2-description-item>
              <c2-description-item label="Door"><Door door={b.door} /></c2-description-item>
              <c2-description-item label="Carrier"><Cut text={b.carrierName} lines={2} /></c2-description-item>
              <c2-description-item label="Reference"><Copyable value={b.ref} label="reference" /></c2-description-item>
              <c2-description-item label="Status"><Status status={b.status} /></c2-description-item>
              <c2-description-item label="Direction">{b.direction === 'inbound' ? 'Inbound (delivery)' : 'Outbound (collection)'}</c2-description-item>
              <c2-description-item label="Load type">{b.loadType === 'ambient' ? 'Ambient' : <Cold load={b.loadType} />}</c2-description-item>
              <c2-description-item label="Pallets"><Num value={b.pallets} /></c2-description-item>
              <c2-description-item label="Gross weight" empty-text="Not given">{b.weightKg === null ? null : <Num value={b.weightKg} unit="kg" />}</c2-description-item>
              <c2-description-item label="Container" empty-text="None">{b.containerNo ? <Copyable value={b.containerNo} label="container number" /> : null}</c2-description-item>
              <c2-description-item label="Trailer plate" empty-text="Not given">{b.plate ? <Copyable value={b.plate} label="plate" /> : null}</c2-description-item>
              <c2-description-item label="Purchase order" empty-text="Not given">{b.po ? <span className="mono po">{b.po}</span> : null}</c2-description-item>
              {b.arrivedAt && <c2-description-item label="Arrived">{fmt.full(b.arrivedAt)}</c2-description-item>}
              {b.completedAt && <c2-description-item label="Completed">{fmt.full(b.completedAt)}</c2-description-item>}
            </c2-description-list>
          </section>
          <section className="section">
            <h2>Load</h2>
            <p className="pre">{b.description || <span className="muted">No description.</span>}</p>
            {b.notes ? <><span className="caption">Notes for the dock</span><p className="pre">{b.notes}</p></> : null}
            {(b.attributes?.length ?? 0) > 0 ? (
              <c2-description-list className="attributes"><span slot="heading" className="caption">Load attributes ({b.attributes!.length})</span>
                {b.attributes!.map(a => <c2-description-item key={a.name} label={a.name}>{a.value || '—'}</c2-description-item>)}
              </c2-description-list>
            ) : <p className="muted small">No load attributes.</p>}
          </section>
        </div>
        <div className="col gap-5">
          <section className="section">
            <div className="section-head"><h2>Dock crew checklist</h2></div>
            {total === 0 && !can.checklist ? <p className="muted">No checklist on this booking.</p> : <>
              <c2-progress value={done} max={Math.max(total, 1)} label={`${done} of ${total} done`} show-value={false}>{`${done} of ${total} done`}</c2-progress>
              <c2-todo-list className="checklist" progress="none" readonly={!can.checklist} placeholder="Add a check, for example: Photograph the damaged pallet wrap" heading="Checklist" heading-level={3}
                tasks={(b.checklist ?? []).map(item => ({ id: String(item.id), label: item.label, done: item.done }))}
                ref={on({
                  'task-toggle': e => checklist({ itemId: Number(e.detail.task.id), done: Boolean(e.detail.task.done) }),
                  'task-add': e => checklist({ add: e.detail.task.label }),
                  'task-change': e => checklist({ itemId: Number(e.detail.task.id), label: e.detail.task.label }),
                  'task-remove': async e => { const task = e.detail.task; if (await confirm({ heading: 'Remove this checklist item?', message: `"${task.label}" is removed from ${b.ref} for everyone.`, confirmLabel: 'Remove item', destructive: true })) checklist({ itemId: Number(task.id), remove: true }); else query.refetch() },
                  'task-archive': () => query.refetch()
                })} />
            </>}
          </section>
          <section className="section">
            <div className="section-head"><h2>History</h2><span className="muted small">{history.data ? `${history.data.length} ${history.data.length === 1 ? 'change' : 'changes'}` : ''}</span></div>
            {history.isPending ? <SkeletonRows rows={4} /> : history.error ? <ErrorState what="The history" error={history.error} retry={() => history.refetch()} /> : (
              <c2-timeline aria-label={`History of ${b.ref}`} className="history">
                {history.data.slice(0, 60).map(h => (
                  <c2-timeline-item key={h.id} datetime={h.createdAt}>
                    <span slot="label">{h.summary} <span className="muted">· {h.actorName}</span></span>
                    <span slot="timestamp"><Ago at={h.createdAt} /></span>
                    {(h.oldValue || h.newValue) && <span className="small change">{h.oldValue && <span className="muted old">{h.oldValue}</span>}{h.oldValue && h.newValue ? ' → ' : ''}{h.newValue}</span>}
                  </c2-timeline-item>
                ))}
              </c2-timeline>
            )}
            {history.data && history.data.length > 60 && <p className="muted small">Showing the latest 60 of {history.data.length} changes.</p>}
          </section>
        </div>
      </div>
      {dialog === 'confirm' && <ConfirmDialog b={b} onClose={() => setDialog(null)} onConfirm={body => run('confirm', body)} />}
      {dialog === 'decline' && <DeclineDialog b={b} onClose={() => setDialog(null)} onDecline={reason => run('decline', { reason }, `${b.ref} declined. The carrier reads your reason.`)} />}
      {phone && primary && <div className="thumb-bar" role="region" aria-label={`Next step for ${b.ref}`}>{primary}</div>}
    </Page>
  )
}

function ConfirmDialog({ b, onClose, onConfirm }: { b: Booking; onClose: () => void; onConfirm: (body: Record<string, unknown>) => Promise<boolean> }) {
  const me = useMe()
  const fmt = useFmt()
  const minutes = Math.round((Date.parse(b.endAt) - Date.parse(b.startAt)) / 60000)
  const [start, setStart] = useState(() => DateTime.fromISO(b.startAt).setZone(me.siteTz).toFormat("yyyy-MM-dd'T'HH:mm"))
  const [door, setDoor] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const startAt = DateTime.fromISO(start, { zone: me.siteTz }).toUTC().toISO() ?? b.startAt
  const endAt = new Date(Date.parse(startAt) + minutes * 60000).toISOString()
  const free = useQuery({ queryKey: ['free-doors', b.id, startAt], queryFn: ({ signal }) => api<{ doors: number[] }>(`/bookings/${b.id}/free-doors${qs({ startAt, endAt })}`, { signal }) })
  useEffect(() => { if (free.data && door && !free.data.doors.includes(Number(door))) setDoor('') }, [free.data])
  async function submit() {
    if (busy) return
    if (!door) { setError('Choose one of the free doors.'); return }
    setBusy(true)
    setError('')
    try { await onConfirm({ door: Number(door), startAt, endAt }); toast(`${b.ref} confirmed on door ${door}, ${fmt.dayWindow(startAt, endAt)}.`, { variant: 'success' }); onClose() }
    catch (e) { setError(e instanceof Error ? e.message : 'Confirming failed.'); free.refetch() }
    finally { setBusy(false) }
  }
  return (
    <c2-modal open label={`Confirm ${b.ref}`} ref={on({ close: onClose })}>
      <span slot="title">Confirm {b.ref}</span>
      <div className="col gap-4 dialog-body">
        <p className="muted">{b.carrierName} · {LOAD[b.loadType]} · {b.pallets} pallets · {minutes} minutes. {b.loadType === 'ambient' ? 'Any free door.' : 'Only doors 1–4 are temperature-controlled.'}</p>
        {error && <c2-banner variant="error" message={error} role="alert" />}
        <c2-form-field label="Start" hint={`Site time, ${me.siteTz}. The window becomes ${fmt.dayWindow(startAt, endAt)}.`}>
          <c2-date-time-picker value={start} time-zone={me.siteTz} step={900} ref={on({ change: e => e.target.value && setStart(e.target.value) })} />
        </c2-form-field>
        <c2-form-field label="Door" necessity="required" hint={free.data ? (free.data.doors.length ? `${free.data.doors.length} free for this window: ${free.data.doors.join(', ')}.` : 'No suitable door is free for this window. Move the start.') : 'Looking for free doors…'}>
          <c2-select placeholder="Choose a free door" value={door ? [door] : []} loading={free.isPending} ref={on({ change: e => { setDoor(e.target.value?.[0] ?? ''); setError('') } })}>
            {(free.data?.doors ?? []).map(d => <c2-list-item key={d} value={String(d)}>{`Door ${d}`}</c2-list-item>)}
          </c2-select>
        </c2-form-field>
      </div>
      <div slot="footer" className="row gap-2"><c2-button className="quiet" onClick={onClose}>Not now</c2-button><c2-button running={busy} disabled={busy} onClick={submit} onKeyDown={e => { if (e.key === 'Enter' && e.repeat) e.preventDefault() }}>Confirm booking</c2-button></div>
    </c2-modal>
  )
}

function DeclineDialog({ b, onClose, onDecline }: { b: Booking; onClose: () => void; onDecline: (reason: string) => Promise<boolean> }) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const field = useRef<HTMLElement>(null)
  async function submit() {
    if (busy) return
    if (!reason.trim()) { setError('Give the carrier a reason they can act on.'); field.current?.focus(); return }
    setBusy(true)
    try { await onDecline(reason.trim()); onClose() } catch (e) { setError(e instanceof Error ? e.message : 'Declining failed.') } finally { setBusy(false) }
  }
  return (
    <c2-modal open label={`Decline ${b.ref}`} ref={on({ close: onClose })}>
      <span slot="title">Decline {b.ref}</span>
      <div className="col gap-4 dialog-body">
        <p className="muted">{b.carrierName} asked for <DayOf at={b.startAt} /> <Window start={b.startAt} end={b.endAt} />. The reason is sent to their dispatchers and stays on the booking.</p>
        <c2-form-field label="Reason for the carrier" necessity="required" error-text={error} hint="Say what would work instead: another door, day or time." counter>
          <c2-textarea rows={4} maxLength={1000} value={reason} placeholder="No frozen door free before Friday; please request Friday 06:00–10:00." ref={on({ input: e => { setReason(e.target.value); setError('') } }, field)} />
        </c2-form-field>
      </div>
      <div slot="footer" className="row gap-2"><c2-button className="quiet" onClick={onClose}>Keep the request</c2-button><c2-button className="danger" running={busy} disabled={busy} onClick={submit}>Decline request</c2-button></div>
    </c2-modal>
  )
}
