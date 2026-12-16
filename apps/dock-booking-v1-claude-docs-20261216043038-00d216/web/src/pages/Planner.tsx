// Scheduler workspace: one week of bookings on one door as time blocks. Door, week and the open sheet are in the URL.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { DateTime } from 'luxon'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useLive } from '../lib/live'
import { api, qs, type Booking } from '../lib/api'
import { Page, PRIMARY, SchedulerOnly, usePhone } from '../Frame'
import { useFmt, useMe } from '../lib/session'
import { announce, Cold, Copyable, Cut, DayOf, Door, ErrorState, LOAD, Num, on, Status, STATUS, toast, toastError, Window } from '../lib/ui'

export default function Planner() { return <SchedulerOnly><PlannerScreen /></SchedulerOnly> }

const DOORS = [...Array.from({ length: 12 }, (_, i) => String(i + 1)), 'unassigned']

function PlannerScreen() {
  const me = useMe()
  const fmt = useFmt()
  const phone = usePhone()
  const navigate = useNavigate()
  const client = useQueryClient()
  const [params, setParams] = useSearchParams()
  const zone = me.siteTz
  const today = DateTime.now().setZone(zone).startOf('day')
  const door = DOORS.includes(params.get('door') ?? '') ? params.get('door')! : '1'
  const dayParam = DateTime.fromISO(params.get('week') ?? '', { zone })
  const day = dayParam.isValid ? dayParam : today
  const week = day.startOf('week').toISODate()!
  const open = Number(params.get('booking') ?? 0)
  const key = ['planner', door, week]
  const query = useQuery({ queryKey: key, queryFn: ({ signal }) => api<{ rows: Booking[] }>(`/planner${qs({ door, week })}`, { signal }), refetchInterval: 60_000 })
  const rows = query.data?.rows ?? []
  const patch = (changes: Record<string, string | null>, replace = true) => setParams(prev => { const next = new URLSearchParams(prev); for (const [k, v] of Object.entries(changes)) { if (v) next.set(k, v); else next.delete(k) } return next }, { replace })
  const doorLabel = door === 'unassigned' ? 'Unassigned requests' : `Door ${door}`

  const events = useMemo(() => rows.flatMap(b => {
    const start = DateTime.fromISO(b.startAt).setZone(zone), end = DateTime.fromISO(b.endAt).setZone(zone)
    // The planner writes the window under the title itself. The reference comes first so that a short block never cuts it;
    // a cold load says so right after it (the block takes one colour, which is the status).
    const title = `${b.ref}${b.loadType === 'ambient' ? '' : ` · ${LOAD[b.loadType]}`} · ${b.carrierName} · ${STATUS[b.status]?.word}`
    const selected = b.id === open
    const color = selected ? 'var(--c2-theme--color-primary)' : b.status === 'completed' ? 'var(--bay-block-done)' : b.status === 'arrived' || b.status === 'at-door' ? 'var(--bay-block-site)' : b.status === 'requested' ? 'var(--bay-block-asked)' : 'var(--bay-block-live)'
    const textColor = selected ? 'var(--c2-theme--color-on-primary)' : b.status === 'completed' ? 'var(--bay-block-done-text)' : 'var(--c2-theme--color-on-surface)'
    const base = { title, color, textColor }
    if (end.toISODate() !== start.toISODate() && end.toFormat('HH:mm') !== '00:00') {
      return [{ ...base, id: `${b.id}`, date: start.toISODate()!, start: start.toFormat('HH:mm'), end: '24:00' }, { ...base, id: `${b.id}~2`, date: end.toISODate()!, start: '00:00', end: end.toFormat('HH:mm') }]
    }
    return [{ ...base, id: `${b.id}`, date: start.toISODate()!, start: start.toFormat('HH:mm'), end: end.toFormat('HH:mm') === '00:00' ? '24:00' : end.toFormat('HH:mm') }]
  }), [rows, open, zone, fmt])

  const moving = useRef(false)
  // The sheet follows the URL. Its close event after Back must not undo the Forward that comes right after.
  const urlChanged = useRef(0)
  // On a phone the week is a strip of day columns that scrolls sideways: bring the chosen day into view.
  // (c2-week-planner has no property for the visible day at narrow widths; recorded as a c2n finding.)
  useEffect(() => {
    if (!phone) return
    const host = document.querySelector('c2-week-planner')
    const show = () => {
      const column = host?.shadowRoot?.querySelectorAll<HTMLElement>('.day-header')[day.weekday - 1]
      const scroller = host?.shadowRoot?.querySelector<HTMLElement>('.scroller')
      if (!column || !scroller) return
      const first = host!.shadowRoot!.querySelector<HTMLElement>('.day-header')!
      scroller.scrollLeft = column.offsetLeft - first.offsetLeft
    }
    const timer = setTimeout(show, 120)
    // The planner goes back to Monday whenever its box changes (a phone's address bar hiding is enough), so put the day back.
    const watch = host ? new ResizeObserver(() => { show(); requestAnimationFrame(show) }) : null
    if (host) watch!.observe(host)
    return () => { clearTimeout(timer); watch?.disconnect() }
  }, [phone, day.toISODate(), query.isPending])
  // After Back or Forward the sheet follows the URL, and its own close events (from the transition that Back started)
  // can arrive when Forward has already put the booking back. Close events just after a history step never clear the URL.
  useEffect(() => { const step = () => { urlChanged.current = performance.now() }; window.addEventListener('popstate', step); return () => window.removeEventListener('popstate', step) }, [])
  // Another scheduler's change shows without a reload.
  useLive(event => { if (event.type === 'booking' && !moving.current) client.invalidateQueries({ queryKey: ['planner'] }) })
  async function move(b: Booking, startAt: string, endAt: string, undoable = true) {
    const previous = client.getQueryData<{ rows: Booking[] }>(key)
    client.setQueryData<{ rows: Booking[] }>(key, old => (old ? { rows: old.rows.map(r => (r.id === b.id ? { ...r, startAt, endAt } : r)) } : old))
    moving.current = true
    try {
      await api(`/bookings/${b.id}/move`, { body: { startAt, endAt } })
      announce(`${b.ref} moved to ${fmt.dayWindow(startAt, endAt)}${door === 'unassigned' ? '' : ` on door ${door}`}.`)
      toast(`${b.ref} moved to ${fmt.dayWindow(startAt, endAt)}${door === 'unassigned' ? '' : ` on door ${door}`}.`, undoable ? { variant: 'success', action: { label: 'Undo', run: () => move({ ...b, startAt, endAt }, b.startAt, b.endAt, false) } } : { variant: 'success' })
    } catch (error) {
      client.setQueryData(key, previous)
      toast(error instanceof Error ? error.message : 'The move was not saved.', { variant: 'error', heading: `${b.ref} is back at ${fmt.dayWindow(b.startAt, b.endAt)}`, duration: 9000, action: { label: 'Try again', run: () => move(b, startAt, endAt, undoable) } })
    } finally { moving.current = false; client.invalidateQueries({ queryKey: key }) }
  }
  function onChange(event: CustomEvent) {
    const { event: block, changes } = event.detail
    const second = String(block.id).endsWith('~2')
    const b = rows.find(r => r.id === Number(String(block.id).replace('~2', '')))
    if (!b) return
    const from = DateTime.fromISO(`${block.date}T${block.start === '24:00' ? '00:00' : block.start}`, { zone })
    const to = DateTime.fromISO(`${changes.date ?? block.date}T${changes.start}`, { zone })
    const oldLength = (h: string, m: string) => Number(h.split(':')[0]) * 60 + Number(h.split(':')[1]) - (Number(m.split(':')[0]) * 60 + Number(m.split(':')[1]))
    const shift = to.diff(from).as('minutes')
    const stretch = oldLength(changes.end, changes.start) - oldLength(block.end, block.start)
    const start = DateTime.fromISO(b.startAt).plus({ minutes: second && shift === 0 ? 0 : shift })
    const end = DateTime.fromISO(b.endAt).plus({ minutes: shift + stretch })
    if (end <= start) return
    move(b, start.toUTC().toISO()!, end.toUTC().toISO()!)
  }
  function onSlot(event: CustomEvent) {
    const d = event.detail
    const start = DateTime.fromISO(`${d.date}T${d.start}`, { zone }).toUTC().toISO()
    const [eh, em] = d.end.split(':').map(Number), [sh, sm] = d.start.split(':').map(Number)
    navigate(`/bookings/new${qs({ door: door === 'unassigned' ? '' : door, start, duration: Math.max(15, eh * 60 + em - sh * 60 - sm), returnTo: `/planner${qs({ door, week: day.toISODate() })}` })}`)
  }
  const step = (delta: number) => patch({ door: DOORS[(DOORS.indexOf(door) + delta + DOORS.length) % DOORS.length], booking: null })
  const selected = rows.find(r => r.id === open)

  return (
    <Page title="Planner" flush description={`${doorLabel} · week of ${fmt.day(`${week}T12:00:00Z`)} · site time ${zone}`}
      actions={<c2-button slot="actions" {...PRIMARY} onClick={() => navigate(`/bookings/new${qs({ door: door === 'unassigned' ? '' : door, returnTo: `/planner${qs({ door, week: day.toISODate() })}` })}`)}>New booking</c2-button>}>
      <c2-sticky className="planner-toolbar">
        <div className="bar">
          <c2-icon-button aria-label="Previous door" onClick={() => step(-1)}><ChevronLeft size={18} /><c2-tooltip>Previous door</c2-tooltip></c2-icon-button>
          <c2-select aria-label="Door" value={[door]} ref={on({ change: e => e.target.value?.[0] && patch({ door: e.target.value[0], booking: null }) })}>
            {DOORS.map(d => <c2-list-item key={d} value={d}>{d === 'unassigned' ? 'Unassigned requests' : `Door ${d}${Number(d) <= 4 ? ' · cold' : ''}`}</c2-list-item>)}
          </c2-select>
          <c2-icon-button aria-label="Next door" onClick={() => step(1)}><ChevronRight size={18} /><c2-tooltip>Next door</c2-tooltip></c2-icon-button>
          {door !== 'unassigned' && <span className="muted small">{Number(door) <= 4 ? 'Temperature-controlled: chilled and frozen loads allowed.' : 'Ambient door: no chilled or frozen loads.'}</span>}
          <span className="end row gap-3 legend" aria-label="Block colours"><span className="swatch asked">Requested</span><span className="swatch live">Confirmed</span><span className="swatch site">On site</span><span className="swatch done">Completed</span></span>
          <span className="muted small">{query.isFetching ? 'Updating…' : `${rows.length} ${rows.length === 1 ? 'booking' : 'bookings'} this week`}</span>
        </div>
        {phone && <div className="bar"><c2-date-strip className="grow" label="Day" value={day.toISODate()!} start={week} days={7} ref={on({ change: e => patch({ week: e.detail?.value ?? e.target.value }), 'range-change': e => e.detail?.start && e.detail.start !== week && patch({ week: e.detail.start }) })} /></div>}
      </c2-sticky>
      {query.error && !query.data ? <div className="page-pad"><ErrorState what={`The week of ${doorLabel.toLowerCase()}`} error={query.error} retry={() => query.refetch()} /></div> : (
        <div className="planner-wrap" aria-busy={query.isPending}>
          {query.isPending && <div className="planner-skeleton" aria-hidden="true">{[18, 34, 52, 26, 60, 44, 30].map((top, i) => <c2-skeleton key={i} style={{ left: `calc(48px + ${i} * (100% - 48px) / 7 + 4px)`, top: `${top}%`, width: 'calc((100% - 48px) / 7 - 8px)', height: 56 }} />)}</div>}
          {!query.isPending && rows.length === 0 && <div className="bar planner-empty"><span>Nothing {door === 'unassigned' ? 'waiting without a door' : `booked on door ${door}`} this week. {door !== 'unassigned' && 'Select a time in the grid to start a booking.'}</span></div>}
          <c2-week-planner className="planner" date={day.toISODate()!} events={events} editable snap-minutes={30} start-hour={0} end-hour={24} week-start="monday" locale={fmt.locale} heading={doorLabel} aria-label={`${doorLabel}, week of ${fmt.day(`${week}T12:00:00Z`)}`}
            ref={on({
              'week-change': e => patch({ week: e.detail.start, booking: null }, false),
              'event-click': e => patch({ booking: String(e.detail.event.id).replace('~2', '') }, false),
              'event-change': onChange,
              'slot-click': onSlot
            })} />
        </div>
      )}
      <c2-sheet open={open > 0} side={phone ? 'bottom' : 'right'} label={selected ? `Booking ${selected.ref}` : 'Booking'} ref={on({ close: () => { if (performance.now() - urlChanged.current < 700) return; if (new URLSearchParams(window.location.search).has('booking')) patch({ booking: null }, false) } })}>
        <span slot="title">{selected ? selected.ref : 'Booking'}</span>
        {open > 0 && <BookingSheet id={open} seed={selected} />}
      </c2-sheet>
    </Page>
  )
}

function BookingSheet({ id, seed }: { id: number; seed?: Booking }) {
  const navigate = useNavigate()
  const client = useQueryClient()
  const query = useQuery({ queryKey: ['booking', id], queryFn: ({ signal }) => api<Booking>(`/bookings/${id}`, { signal }) })
  const b = query.data ?? seed
  const [busy, setBusy] = useState('')
  if (!b) return query.error ? <ErrorState what="The booking" error={query.error} retry={() => query.refetch()} /> : <div className="col gap-2"><c2-skeleton variant="text" lines={6} /></div>
  const can = query.data?.can ?? {}
  const act = async (action: string, message: string) => {
    if (busy) return
    setBusy(action)
    try { client.setQueryData(['booking', id], await api(`/bookings/${id}/${action}`, { body: {} })); toast(message, { variant: 'success' }); client.invalidateQueries({ queryKey: ['planner'] }) } catch (error) { toastError(error) } finally { setBusy('') }
  }
  return (
    <div className="col gap-4 sheet-body">
      <div className="row gap-2 wrap"><Status status={b.status} /><Cold load={b.loadType} /></div>
      <c2-description-list>
        <c2-description-item label="Window"><DayOf at={b.startAt} /> <Window start={b.startAt} end={b.endAt} /></c2-description-item>
        <c2-description-item label="Door"><Door door={b.door} /></c2-description-item>
        <c2-description-item label="Carrier"><Cut text={b.carrierName} lines={3} /></c2-description-item>
        <c2-description-item label="Reference"><Copyable value={b.ref} label="reference" /></c2-description-item>
        <c2-description-item label="Pallets"><Num value={b.pallets} /></c2-description-item>
        <c2-description-item label="Plate" empty-text="Not given">{b.plate ? <Copyable value={b.plate} label="plate" /> : null}</c2-description-item>
        <c2-description-item label="Container" empty-text="None">{b.containerNo ? <Copyable value={b.containerNo} label="container number" /> : null}</c2-description-item>
        <c2-description-item label="Purchase order" empty-text="Not given">{b.po ? <span className="mono po">{b.po}</span> : null}</c2-description-item>
      </c2-description-list>
      <p className="pre">{b.description || <span className="muted">No description.</span>}</p>
      <c2-link-button href={`/bookings/${b.id}`}>Open the full booking</c2-link-button>
      <div className="row gap-2 wrap sheet-actions">
        {can.arrive && <c2-button running={busy === 'arrive'} onClick={() => act('arrive', `${b.ref} arrived.`)}>Mark arrived</c2-button>}
        {can.toDoor && <c2-button running={busy === 'to-door'} onClick={() => act('to-door', `${b.ref} sent to door ${b.door}.`)}>Send to door {b.door}</c2-button>}
        {can.confirm && <c2-button onClick={() => navigate(`/bookings/${b.id}`)}>Answer the request</c2-button>}
        <c2-button className="quiet" onClick={() => navigate(`/messages/${b.id}`)}>Conversation</c2-button>
        {can.edit && <c2-button className="quiet" onClick={() => navigate(`/bookings/${b.id}/edit`)}>Edit</c2-button>}
      </div>
    </div>
  )
}
