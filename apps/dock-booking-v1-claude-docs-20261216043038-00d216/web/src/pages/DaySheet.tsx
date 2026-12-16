// Gate and dock crew screen for one day, built for a phone: pick the day, see arrivals by stage, move a truck on with one tap.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { DateTime } from 'luxon'
import { api, type Booking } from '../lib/api'
import { NotFound, Page, SchedulerOnly, todayIso, usePhone } from '../Frame'
import { useLiveConnected } from '../lib/live'
import { useFmt, useMe } from '../lib/session'
import { Cold, confirm, Cut, Door, ErrorState, Mono, on, SkeletonRows, Status, toast, toastError, useInterval, Window } from '../lib/ui'

export default function DaySheet() { return <SchedulerOnly><Sheet /></SchedulerOnly> }

const STAGES: [string, string, string][] = [['due', 'Due', 'Confirmed, not at the gate yet'], ['yard', 'In the yard', 'Arrived, waiting for the door'], ['door', 'At a door', 'Loading or unloading'], ['done', 'Done', 'Completed or no-show']]
const NEXT: Record<string, [string, string] | undefined> = { due: ['arrive', 'Arrived'], yard: ['to-door', 'Send to door'], door: ['complete', 'Complete'] }

function Sheet() {
  const { date = '' } = useParams()
  const me = useMe()
  const fmt = useFmt()
  const phone = usePhone()
  const navigate = useNavigate()
  const client = useQueryClient()
  const live = useLiveConnected()
  const today = todayIso(me.siteTz)
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(date) && DateTime.fromISO(date).isValid
  const query = useQuery({ queryKey: ['day', date], queryFn: ({ signal }) => api<{ rows: Booking[] }>(`/day/${date}`, { signal }), enabled: valid, refetchInterval: 20_000 })
  const [selected, setSelected] = useState(0)
  const [busy, setBusy] = useState(0)
  const [now, setNow] = useState(Date.now())
  const [refText, setRefText] = useState('')
  const [refError, setRefError] = useState('')
  const pending = useRef(new Set<number>())
  useInterval(() => setNow(Date.now()), 10_000)
  useEffect(() => { setSelected(0); setRefError('') }, [date])
  // Keep the row being read where it is when a refresh adds or removes rows above it.
  const anchor = useRef<{ id: string; top: number } | null>(null)
  useEffect(() => {
    const note = () => {
      const rows = [...document.querySelectorAll<HTMLElement>('.truck')]
      const middle = window.innerHeight / 2
      let best: HTMLElement | null = null
      for (const el of rows) { const top = el.getBoundingClientRect().top; if (top >= 0 && top < window.innerHeight && (!best || Math.abs(top - middle) < Math.abs(best.getBoundingClientRect().top - middle))) best = el }
      anchor.current = best ? { id: best.id, top: best.getBoundingClientRect().top } : null
    }
    note()
    document.addEventListener('scroll', note, { capture: true, passive: true })
    const timer = setInterval(note, 1000)
    return () => { document.removeEventListener('scroll', note, { capture: true }); clearInterval(timer) }
  }, [])
  useLayoutEffect(() => {
    const kept = anchor.current
    const el = kept && document.getElementById(kept.id)
    if (!kept || !el) return
    const delta = el.getBoundingClientRect().top - kept.top
    if (Math.abs(delta) < 2 || Math.abs(delta) > 2000) return
    let scroller: Element | null = el.parentElement
    while (scroller) {
      const style = getComputedStyle(scroller)
      if (/(auto|scroll)/.test(style.overflowY) && scroller.scrollHeight > scroller.clientHeight) break
      scroller = scroller.parentElement ?? ((scroller.getRootNode() as ShadowRoot).host ?? null)
    }
    if (scroller) scroller.scrollTop += delta; else window.scrollBy(0, delta)
    anchor.current = { id: kept.id, top: el.getBoundingClientRect().top }
  }, [query.dataUpdatedAt])
  if (!valid) return <NotFound what={`No day ${date}`} />
  const rows = query.data?.rows ?? []

  async function act(b: Booking, action: string) {
    if (pending.current.has(b.id)) return
    if (action === 'no-show' && !(await confirm({ heading: `Mark ${b.ref} as no-show?`, message: `${b.carrierName} was due ${fmt.window(b.startAt, b.endAt)} on door ${b.door}. The door is released and the carrier is told.`, confirmLabel: 'Mark no-show', destructive: true }))) return
    pending.current.add(b.id)
    setBusy(b.id)
    try {
      await api(`/bookings/${b.id}/${action}`, { body: action === 'complete' ? { force: true } : {} })
      toast(action === 'arrive' ? `${b.ref} arrived ${fmt.time(new Date())}, checked in by ${me.user.name}.` : action === 'to-door' ? `${b.ref} sent to door ${b.door}.` : action === 'complete' ? `${b.ref} completed ${fmt.time(new Date())}.` : `${b.ref} marked no-show.`, { variant: 'success' })
      await client.invalidateQueries({ queryKey: ['day', date] })
    } catch (error) { toastError(error); client.invalidateQueries({ queryKey: ['day', date] }) } finally { pending.current.delete(b.id); setBusy(0) }
  }
  function find(digits: string) {
    const ref = `BK-${digits}`
    const row = rows.find(r => r.ref === ref)
    if (!row) { setRefError(`No truck with reference ${ref} on ${fmt.day(`${date}T12:00:00Z`)}. Check the digits or pick another day.`); return }
    setRefError('')
    setSelected(row.id)
    requestAnimationFrame(() => { const el = document.getElementById(`truck-${row.id}`); el?.scrollIntoView({ block: 'center' }); el?.focus({ preventScroll: true }) })
  }
  const chosen = rows.find(r => r.id === selected)
  const chosenNext = chosen ? NEXT[chosen.stage ?? ''] : undefined

  return (
    <Page title="Day sheet" flush description={`${fmt.dayLong(`${date}T12:00:00Z`)}${date === today ? ' · today' : ''} · site time ${me.siteTz}`}>
      <div className="bar day-controls">
        <c2-date-strip className="day-strip" label="Day" value={date} days={phone ? 5 : 7} min={DateTime.fromISO(today).minus({ days: 14 }).toISODate()!} max={DateTime.fromISO(today).plus({ days: 14 }).toISODate()!}
          ref={on({ change: e => { const value = e.detail?.value ?? e.target.value; if (value && value !== date) navigate(`/day/${value}`) } })} />
        <c2-form-field className="ref-field" label="Find by reference" error-text={refError} hint="Type the six digits.">
          <c2-mask-input mask="BK-999999" include-literals inputmode="numeric" placeholder="BK-______" value={refText} aria-label="Booking reference"
            ref={on({ input: e => { setRefText(e.target.value); setRefError('') }, complete: e => find(String(e.detail?.rawValue ?? e.target.rawValue ?? e.target.value).replace(/\D/g, '').slice(-6)) })} />
        </c2-form-field>
      </div>
      {!live && <div className="bar"><c2-banner variant="warning" message="Live updates are interrupted. The sheet still refreshes every 20 seconds and reconnects by itself." /></div>}
      {query.isPending ? <div className="page-pad"><SkeletonRows rows={9} height={52} /></div>
        : query.error && !query.data ? <div className="page-pad"><ErrorState what="The day sheet" error={query.error} retry={() => query.refetch()} /></div>
        : rows.length === 0 ? <div className="page-pad"><c2-status-panel status="neutral" align="start" heading={`No arrivals on ${fmt.day(`${date}T12:00:00Z`)}`} description="No confirmed booking starts on this day. Pick another day in the strip, or plan one.">
            <div slot="actions" className="row gap-2"><c2-link-button href={`/day/${today}`}>Today</c2-link-button><c2-link-button href="/planner">Open the planner</c2-link-button></div></c2-status-panel></div>
        : STAGES.map(([stage, label, hint]) => {
          const list = rows.filter(r => r.stage === stage)
          return (
            <section key={stage} id={stage} aria-label={label}>
              <div className="stage-head"><h2>{label}</h2><Mono>{list.length}</Mono><span className="muted small">{hint}</span></div>
              {list.length === 0 ? <p className="muted stage-empty">No trucks {label.toLowerCase()}.</p> : list.map(b => {
                const next = NEXT[stage]
                const freeLeft = b.freeUntil ? Math.ceil((Date.parse(b.freeUntil) - now) / 60000) : null
                const lateNow = stage === 'due' ? Math.floor((now - Date.parse(b.startAt)) / 60000) : 0
                return (
                  <div key={b.id} id={`truck-${b.id}`} className={b.id === selected ? 'truck selected' : 'truck'} tabIndex={0} role="group" aria-label={`${b.ref}, ${b.carrierName}, ${fmt.window(b.startAt, b.endAt)}, door ${b.door}`} onClick={() => setSelected(b.id)} onFocus={() => setSelected(b.id)}>
                    {(lateNow > 15 || (freeLeft !== null && freeLeft < 0)) && <span className="late danger">{freeLeft !== null && freeLeft < 0 ? `${fmt.number(-freeLeft)} min over free time` : `${fmt.number(lateNow)} min late`}</span>}
                    <span className="t-time"><Window start={b.startAt} end={b.endAt} big /></span>
                    <span><Door door={b.door} big /></span>
                    <span className="t-carrier"><Cut text={b.carrierName} lines={phone ? 1 : 2} /></span>
                    <span><Mono>{b.ref}</Mono></span>
                    <span>{b.plate ? <Mono>{b.plate}</Mono> : <span className="muted">No plate</span>}</span>
                    <span className="row gap-1 wrap"><Status status={b.status} /><Cold load={b.loadType} />
                      {freeLeft !== null && freeLeft >= 0 && <span className="small free"><c2-countdown date={b.freeUntil!} display="clock" units="hours minutes seconds" locale={fmt.locale} aria-label="Free time left" /> free</span>}
                    </span>
                    <span className="t-action row gap-1">
                      {next && !phone && <c2-button className="quiet" running={busy === b.id} disabled={busy === b.id} onClick={e => { e.stopPropagation(); act(b, next[0]) }}>{next[0] === 'to-door' ? `Send to door ${b.door}` : next[1]}</c2-button>}
                      {stage === 'due' && lateNow > 60 && !phone && <c2-button className="danger" onClick={e => { e.stopPropagation(); act(b, 'no-show') }}>No-show</c2-button>}
                      <c2-link-button href={`/bookings/${b.id}`} aria-label={`Open booking ${b.ref}`}>Open</c2-link-button>
                    </span>
                  </div>
                )
              })}
            </section>
          )
        })}
      <div className="page-pad small muted row gap-1">Free time is two hours from the later of the booked start and the arrival.
        <c2-toggletip label="How free time and detention are calculated">A truck has two hours of free time, counted from the later of its booked start and its arrival at the gate. When it is completed after that, the site charges 60.00 euro for every started hour beyond the free time.</c2-toggletip>
      </div>
      {phone && chosen && (
        <div className="thumb-bar" role="region" aria-label={`Actions for ${chosen.ref}`}>
          {chosenNext ? <c2-button running={busy === chosen.id} disabled={busy === chosen.id} onClick={() => act(chosen, chosenNext[0])}>{chosenNext[0] === 'to-door' ? `Send ${chosen.ref} to door ${chosen.door}` : `${chosenNext[1]}: ${chosen.ref}`}</c2-button>
            : <c2-button className="quiet" onClick={() => navigate(`/bookings/${chosen.id}`)}>Open {chosen.ref}</c2-button>}
          {chosen.stage === 'due' && Math.floor((now - Date.parse(chosen.startAt)) / 60000) > 60 && <c2-button className="danger no-show" onClick={() => act(chosen, 'no-show')}>No-show</c2-button>}
        </div>
      )}
    </Page>
  )
}
