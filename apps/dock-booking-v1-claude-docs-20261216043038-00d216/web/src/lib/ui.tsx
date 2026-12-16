// Small shared pieces: event binding for custom elements, toasts, and how a booking reads everywhere
// (window, door, carrier, reference, status, in that order).
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { confirm as c2confirm } from '@c2n/components/confirm-dialog'
import type { ToastRegion } from '@c2n/components/toast'
import { ApiError, type Booking } from './api'
import { useFmt, useMe } from './session'

type Handlers = Record<string, (event: any) => void>
// Custom-element events as a ref callback: <c2-select ref={on({ change: e => ... })}>.
export function on<T extends HTMLElement = HTMLElement>(handlers: Handlers, ref?: { current: T | null }) {
  return (element: T | null) => {
    if (ref) ref.current = element
    if (!element) return
    const entries = Object.entries(handlers)
    for (const [name, handler] of entries) element.addEventListener(name, handler)
    return () => { for (const [name, handler] of entries) element.removeEventListener(name, handler) }
  }
}

// ---- toasts ----------------------------------------------------------------------------------------------
let region: ToastRegion | null = null
const actions = new Map<string, () => void>()
let sequence = 0
// Says a result to screen-reader users without moving focus: the text goes into the polite live region of the frame.
export function announce(text: string) {
  const region = document.getElementById('announcer')
  if (!region) return
  region.textContent = ''
  setTimeout(() => { region.textContent = text }, 60)
}
export function toast(message: string, options: { variant?: 'neutral' | 'info' | 'success' | 'warning' | 'error'; heading?: string; action?: { label: string; run: () => void }; duration?: number } = {}) {
  const id = `t${++sequence}`
  if (options.action) actions.set(id, options.action.run)
  region?.show({ id, message, heading: options.heading, variant: options.variant ?? 'neutral', duration: options.duration ?? (options.action ? 6000 : 4500), dismissible: true, actionLabel: options.action?.label, actionPlacement: 'end', showProgress: Boolean(options.action) })
  return id
}
export const toastError = (error: unknown, fallback = 'That did not work. Try again.') => toast(error instanceof ApiError || error instanceof Error ? error.message : fallback, { variant: 'error', duration: 8000 })
export function ToastHost() {
  // On a phone the bottom edge belongs to the primary action and the navigation, so messages come in at the top.
  const [phone, setPhone] = useState(() => window.matchMedia('(max-width: 599px)').matches)
  useEffect(() => { const query = window.matchMedia('(max-width: 599px)'); const change = () => setPhone(query.matches); query.addEventListener('change', change); return () => query.removeEventListener('change', change) }, [])
  return (
    <c2-toast-region
      position={phone ? 'top-center' : 'bottom-right'}
      label="Messages"
      ref={on<ToastRegion>({
        'toast-action': event => { actions.get(event.detail.id)?.(); actions.delete(event.detail.id) },
        'toast-dismiss': event => { setTimeout(() => actions.delete(event.detail.id), 0) }
      }, { get current() { return region }, set current(value) { region = value } })}
    />
  )
}

export const confirm = (options: { heading: string; message: string; confirmLabel: string; cancelLabel?: string; destructive?: boolean }) => c2confirm({ cancelLabel: 'Keep as is', ...options })

// ---- how a booking reads ---------------------------------------------------------------------------------
export const STATUS: Record<string, { word: string; tone: 'neutral' | 'primary' | 'danger' | 'success' | 'warning' | 'info' }> = {
  requested: { word: 'Requested', tone: 'warning' }, confirmed: { word: 'Confirmed', tone: 'primary' }, arrived: { word: 'In the yard', tone: 'primary' }, 'at-door': { word: 'At door', tone: 'primary' },
  completed: { word: 'Completed', tone: 'neutral' }, declined: { word: 'Declined', tone: 'neutral' }, cancelled: { word: 'Cancelled', tone: 'neutral' }, 'no-show': { word: 'No-show', tone: 'neutral' }
}
export const LOAD: Record<string, string> = { ambient: 'Ambient', chilled: 'Chilled', frozen: 'Frozen' }

export const Status = ({ status }: { status: string }) => <c2-badge tone={STATUS[status]?.tone ?? 'neutral'} className={`status status-${status}`}>{STATUS[status]?.word ?? status}</c2-badge>
// The cyan mark, always with the word; ambient loads carry no mark.
export const Cold = ({ load }: { load: string }) => (load === 'ambient' ? null : <c2-badge tone="info">{LOAD[load]}</c2-badge>)
export const Mono = ({ children, big }: { children: ReactNode; big?: boolean }) => <span className={big ? 'mono mono-big' : 'mono'}>{children}</span>
export const Door = ({ door, big }: { door: number | null; big?: boolean }) => (door ? <Mono big={big}>D{String(door).padStart(2, '0')}</Mono> : <span className="muted">No door</span>)

// Clock time in site time, through c2-format-date so the chosen regional format and clock apply.
export function Clock({ at, big }: { at: string; big?: boolean }) {
  const fmt = useFmt()
  return <c2-format-date className={big ? 'mono mono-big' : 'mono'} date={at} hour="2-digit" minute="2-digit" time-zone={fmt.siteTz} hour-format={fmt.hour12 ? '12' : '24'} locale={fmt.locale} />
}
export const Window = ({ start, end, big }: { start: string; end: string; big?: boolean }) => <span className="window"><Clock at={start} big={big} /><span className={big ? 'mono mono-big' : 'mono'}>–</span><Clock at={end} big={big} /></span>
export function DayOf({ at }: { at: string }) {
  const fmt = useFmt()
  return <c2-format-date date={at} weekday="short" day="numeric" month="short" year={fmt.otherYear(at) ? 'numeric' : undefined} time-zone={fmt.siteTz} locale={fmt.locale} />
}
export function Money({ value }: { value: number }) {
  const { settings } = useMe()
  return <c2-format-number className="num" value={value} type="currency" currency="EUR" locale={settings.locale} />
}
export function Num({ value, unit }: { value: number; unit?: string }) {
  const { settings } = useMe()
  return <span className="num"><c2-format-number value={value} locale={settings.locale} maximum-fraction-digits={3} />{unit ? ` ${unit}` : ''}</span>
}
// Relative time with the exact site time on hover and focus.
export function Ago({ at }: { at: string }) {
  const fmt = useFmt()
  return <span className="ago" tabIndex={0}><c2-relative-time date={at} locale={fmt.locale} format="short" /><c2-tooltip>{fmt.full(at)} site time</c2-tooltip></span>
}
// Reference, plate or container: mono capitals, never cut, copied in one action.
export const Copyable = ({ value, label }: { value: string; label: string }) => (
  <span className="copyable"><Mono>{value}</Mono><c2-copy-button value={value} label={`Copy ${label}`} copied-label={`${label} copied`} reveal="always" ref={on({ copied: () => toast(`${label[0].toUpperCase()}${label.slice(1)} ${value} copied.`) })} /></span>
)
// Long names cut to one line, the full value on hover and focus.
export const Cut = ({ text, lines = 1 }: { text: string; lines?: number }) => (
  <span className="cut" tabIndex={0} title={text} style={{ ['--c2-truncate__content--line-clamp' as string]: lines }}><c2-truncate>{text}</c2-truncate><c2-tooltip>{text}</c2-tooltip></span>
)

// One booking on one line: window, door, carrier, reference, status.
export function BookingLine({ b, showDay = true }: { b: Booking; showDay?: boolean }) {
  return (
    <span className="booking-line">
      <span className="bl-time">{showDay && <span className="muted"><DayOf at={b.startAt} /></span>}<Window start={b.startAt} end={b.endAt} /></span>
      <span className="bl-door"><Door door={b.door} /></span>
      <span className="bl-carrier"><Cut text={b.carrierName} /></span>
      <Mono>{b.ref}</Mono>
      <span className="bl-status"><Status status={b.status} /><Cold load={b.loadType} /></span>
    </span>
  )
}

// ---- states ----------------------------------------------------------------------------------------------
export function ErrorState({ error, retry, what }: { error: unknown; retry?: () => void; what: string }) {
  const message = error instanceof Error ? error.message : 'The site server did not answer.'
  return (
    <c2-status-panel status="error" heading={`${what} could not be loaded`} description={message} align="start">
      {retry && <c2-button slot="actions" className="quiet" onClick={retry}>Try again</c2-button>}
    </c2-status-panel>
  )
}
export function EmptyState({ heading, description, children }: { heading: string; description: string; children?: ReactNode }) {
  return <c2-status-panel status="neutral" heading={heading} description={description} align="start">{children && <div slot="actions" className="row gap-2">{children}</div>}</c2-status-panel>
}
export const SkeletonRows = ({ rows = 8, height = 36 }: { rows?: number; height?: number }) => (
  <div className="skeleton-rows" aria-busy="true" aria-label="Loading">{Array.from({ length: rows }, (_, i) => <c2-skeleton key={i} style={{ height: height - 8, margin: '4px 0', display: 'block' }} />)}</div>
)

export function useInterval(run: () => void, ms: number) {
  const ref = useRef(run)
  ref.current = run
  useEffect(() => { const id = setInterval(() => ref.current(), ms); return () => clearInterval(id) }, [ms])
}
export const errorMessage = (error: unknown) => (error instanceof Error ? error.message : 'That did not work. Try again.')
