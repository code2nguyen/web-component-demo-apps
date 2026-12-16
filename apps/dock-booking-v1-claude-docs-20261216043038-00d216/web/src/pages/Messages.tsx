// Conversations per booking: the list beside the open conversation on desktop, one at a time on a phone.
import { Fragment, memo, useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ApiError, type Booking } from '../lib/api'
import { Forbidden, NotFound, Page, usePhone } from '../Frame'
import { useLive, useLiveConnected } from '../lib/live'
import { useFmt, useMe } from '../lib/session'
import { Ago, BookingLine, Clock, Cut, EmptyState, ErrorState, Mono, on, SkeletonRows } from '../lib/ui'

type Message = { id: number; kind: 'message' | 'event'; authorId: string | null; authorName: string; authorSide: string; body: string; createdAt: string; clientId?: string | null; state?: 'sending' | 'failed' }

// The messages of a conversation. Memoized: typing in the composer or a read receipt does not draw the thread again.
const Thread = memo(function Thread({ items, meId, fmt, onRetry }: { items: Message[]; meId: string; fmt: ReturnType<typeof useFmt>; onRetry: (body: string, clientId: string) => void }) {
  let lastDay = ''
  return <>{items.map(m => {
          const day = fmt.dayLong(m.createdAt)
          const head = day !== lastDay ? <c2-separator key={`d${m.id}`} className="day-sep">{day}</c2-separator> : null
          lastDay = day
          if (m.kind === 'event') return <Fragment key={m.id}>{head}<div className="event-line" role="note"><Clock at={m.createdAt} /> · {m.body} · {m.authorName}</div></Fragment>
          const own = m.authorId === meId
          return (
            <Fragment key={m.id > 0 ? m.id : m.clientId}>{head}
              <c2-chat-message align={own ? 'right' : 'left'} className={own ? 'msg own' : 'msg'} data-state={m.state ?? 'sent'}>
                <c2-avatar slot="avatar" name={m.authorName} initial-count={2} />
                <span slot="title">{own ? 'You' : m.authorName}<span className="muted"> · {m.authorSide === 'site' ? 'Waalhaven' : 'Carrier'}</span></span>
                <span slot="header-time" className="muted small"><Clock at={m.createdAt} /></span>
                <span className="pre">{m.body}</span>
                {m.state === 'sending' && <span slot="footer-time" className="muted small">Sending…</span>}
                {m.state === 'failed' && <span slot="footer-time" className="row gap-2 small"><span className="danger">Not sent. Your text is kept.</span><c2-button className="quiet" onClick={() => onRetry(m.body, m.clientId!)}>Retry</c2-button></span>}
              </c2-chat-message>
            </Fragment>
          )
  })}</>
})

export default function Messages() {
  const { bookingId } = useParams()
  const me = useMe()
  const navigate = useNavigate()
  const list = useQuery({ queryKey: ['conversations'], queryFn: ({ signal }) => api<{ rows: Booking[] }>('/conversations?limit=60', { signal }) })
  const rows = list.data?.rows ?? []
  const carrier = me.user.role === 'carrier'
  const phone = usePhone()
  return (
    <Page title="Messages" flush fill description={phone && bookingId ? `Site time ${me.siteTz}` : `One conversation per booking, between the carrier's dispatchers and the dock schedulers · site time ${me.siteTz}`}>
      <c2-master-detail className="messages" open={Boolean(bookingId)} breakpoint={760} back-label="All conversations" detail-label="Conversation" ref={on({ 'close-request': e => { e.preventDefault(); navigate('/messages') } })}>
        <c2-scroll-area slot="master" className="conv-list" label="Conversations" aria-busy={list.isPending}>
          {list.isPending ? <div className="page-pad"><SkeletonRows rows={8} height={60} /></div>
            : list.error && !list.data ? <div className="page-pad"><ErrorState what="Conversations" error={list.error} retry={() => list.refetch()} /></div>
            : rows.length === 0 ? <div className="page-pad"><EmptyState heading="No conversations yet" description={carrier ? 'Every booking gets its own conversation with the dock schedulers. Request a booking and ask your first question there.' : 'Conversations appear here as soon as a carrier or a scheduler writes about a booking.'}>{carrier && <c2-link-button href="/bookings/new">Request a booking</c2-link-button>}</EmptyState></div>
            : (
              <c2-list aria-label="Conversations" value={bookingId ? [bookingId] : []}>
                {rows.map(row => (
                  <c2-list-item key={row.id} value={String(row.id)} href={`/messages/${row.id}`} current={String(row.id) === bookingId}>
                    <span className="conv-row">
                      <span className="row gap-2"><Mono>{row.ref}</Mono>{(row.unread ?? 0) > 0 && <c2-badge tone="danger" count={row.unread} aria-label={`${row.unread} unread`} />}</span>
                      <span className="muted small"><Ago at={row.activityAt!} /></span>
                      <span className="small conv-carrier"><Cut text={row.carrierName} /></span>
                      <span className="small muted conv-last"><Cut text={row.lastMessage ?? 'No messages yet. Write the first one.'} /></span>
                    </span>
                  </c2-list-item>
                ))}
              </c2-list>
            )}
        </c2-scroll-area>
        <div slot="detail" className="conv-detail">{bookingId && <Conversation key={bookingId} bookingId={Number(bookingId)} raw={bookingId} />}</div>
        <c2-status-panel slot="placeholder" status="neutral" heading="Pick a conversation" description="Choose a booking on the left to read and answer its messages." />
      </c2-master-detail>
    </Page>
  )
}

function Conversation({ bookingId, raw }: { bookingId: number; raw: string }) {
  const me = useMe()
  const fmt = useFmt()
  const client = useQueryClient()
  const live = useLiveConnected()
  const draftKey = `bayline:msg:${bookingId}`
  const first = useQuery({ queryKey: ['conversation', bookingId], queryFn: ({ signal }) => api<{ booking: Booking; messages: Message[]; hasMore: boolean }>(`/conversations/${bookingId}`, { signal }), gcTime: 0, staleTime: 0, retry: false })
  const [items, setItems] = useState<Message[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [draft, setDraft] = useState(() => sessionStorage.getItem(draftKey) ?? '')
  const input = useRef<any>(null)
  const log = useRef<any>(null)
  const merge = (incoming: Message[]) => setItems(old => {
    const byId = new Map<string, Message>()
    for (const m of [...old, ...incoming]) {
      if (m.clientId && m.id > 0) { for (const [key, value] of byId) if (value.clientId === m.clientId && value.id < 0) byId.delete(key) }
      byId.set(m.id > 0 ? `s${m.id}` : `c${m.clientId}`, m)
    }
    return [...byId.values()].sort((a, b) => (a.id > 0 && b.id > 0 ? a.id - b.id : a.id > 0 ? -1 : b.id > 0 ? 1 : b.id - a.id))
  })
  const markRead = () => api(`/conversations/${bookingId}/read`, { method: 'POST', body: {} }).then(counts => { client.setQueryData(['unread'], counts); client.invalidateQueries({ queryKey: ['conversations'] }); client.invalidateQueries({ queryKey: ['notifications'] }) }).catch(() => {})
  useEffect(() => { if (first.data) { merge(first.data.messages); setHasMore(first.data.hasMore); markRead(); requestAnimationFrame(() => log.current?.scrollToBottom?.('instant')) } }, [first.data])
  useEffect(() => { if (input.current && input.current.value !== draft) input.current.value = draft }, [first.isSuccess])
  // Live messages are taken in together: a burst of twenty is one update of the list and one read receipt, not twenty.
  const arriving = useRef<Message[]>([])
  const arrivedFromOthers = useRef(false)
  const arrivingTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(arrivingTimer.current), [])
  const takeIn = () => {
    arrivingTimer.current = undefined
    // At most six at a time, so that drawing a burst never holds a keystroke for more than a frame or two.
    const batch = arriving.current.splice(0, 6)
    if (!batch.length) return
    if (arriving.current.length) arrivingTimer.current = setTimeout(takeIn, 32)
    merge(batch)
    if (batch.some(m => m.authorId !== me.user.id)) arrivedFromOthers.current = true
    if (!arriving.current.length && arrivedFromOthers.current) { arrivedFromOthers.current = false; if (document.visibilityState === 'visible' && log.current?.atBottom !== false) markRead() }
  }
  useLive(event => {
    if (event.type === 'message' && event.bookingId === bookingId && event.message) { arriving.current.push(event.message); arrivingTimer.current ??= setTimeout(takeIn, 100) }
    if (event.type === 'read' && event.bookingId === undefined) first.refetch()
  })
  async function older() {
    const oldest = items.find(m => m.id > 0)
    if (!oldest || loadingOlder) return
    setLoadingOlder(true)
    try { const page = await api<{ messages: Message[]; hasMore: boolean }>(`/conversations/${bookingId}?before=${oldest.id}`); merge(page.messages); setHasMore(page.hasMore) } catch { /* the control stays; scrolling up again retries */ } finally { setLoadingOlder(false) }
  }
  const counter = useRef(0)
  async function send(body: string, clientId: string = crypto.randomUUID()) {
    const optimistic: Message = { id: -Date.now() - ++counter.current, kind: 'message', authorId: me.user.id, authorName: me.user.name, authorSide: me.user.role === 'carrier' ? 'carrier' : 'site', body, createdAt: new Date().toISOString(), clientId, state: 'sending' }
    setItems(old => [...old.filter(m => m.clientId !== clientId), optimistic])
    requestAnimationFrame(() => log.current?.scrollToBottom?.('smooth'))
    try {
      const saved = await api<Message>(`/conversations/${bookingId}/messages`, { body: { body, clientId } })
      merge([saved])
      client.invalidateQueries({ queryKey: ['conversations'] })
    } catch (error) {
      // An ended session leads to sign-in: keep the text so it is back in the composer afterwards.
      if (error instanceof ApiError && error.status === 401) sessionStorage.setItem(draftKey, body)
      setItems(old => old.map(m => (m.clientId === clientId && m.id < 0 ? { ...m, state: 'failed' } : m)))
    }
  }
  function submit(event: CustomEvent<string>) {
    const body = String(event.detail ?? '').replace(/\s+$/, '')
    if (!body.trim()) { event.preventDefault(); return }
    setDraft('')
    sessionStorage.removeItem(draftKey)
    send(body)
  }

  const sendNow = useRef(send); sendNow.current = send
  const retry = useCallback((body: string, clientId: string) => { sendNow.current(body, clientId) }, [])
  if (first.isPending) return <div className="conversation"><div className="conv-head"><c2-skeleton variant="text" lines={2} /></div><div className="page-pad grow">{[60, 40, 72, 48, 64].map((w, i) => <c2-skeleton key={i} style={{ display: 'block', height: 44, width: `${w}%`, margin: i % 2 ? '12px 0 12px auto' : '12px 0' }} />)}</div></div>
  if (first.error && !first.data) {
    if (first.error instanceof ApiError && first.error.status === 404) return <NotFound what={`No conversation for booking ${raw}`} />
    if (first.error instanceof ApiError && first.error.status === 403) return <Forbidden reason="carrier" />
    return <div className="page-pad"><ErrorState what="The conversation" error={first.error} retry={() => first.refetch()} /></div>
  }
  const b = first.data.booking
  return (
    <div className="conversation">
      <div className="conv-head">
        <BookingLine b={b} />
        <span className="row gap-3 small"><span className="muted"><Cut text={b.description || 'No load description'} /></span><c2-link-button className="end" href={`/bookings/${b.id}`}>Open booking</c2-link-button></span>
      </div>
      {!live && <c2-banner variant="warning" message="Live connection lost. Messages you send still go out; new ones appear when Bayline reconnects, which it tries every two seconds." />}
      <c2-chat-message-list ref={on({ 'load-older': older }, log)} label={`Conversation about ${b.ref}`} has-more={hasMore} loading={loadingOlder} jump-label="New messages: jump to the latest">
        <span slot="loading" className="event-line">Loading older messages…</span>
        <div slot="empty" className="page-pad"><EmptyState heading="No messages yet" description={`Write the first message about ${b.ref}. The ${me.user.role === 'carrier' ? 'dock schedulers' : "carrier's dispatchers"} get it in their inbox.`} /></div>
        <Thread items={items} meId={me.user.id} fmt={fmt} onRetry={retry} />
      </c2-chat-message-list>
      <div className="composer">
        <c2-chat-input ref={on({ 'submit-message': submit, input: e => { setDraft(e.target.value); if (e.target.value) sessionStorage.setItem(draftKey, e.target.value); else sessionStorage.removeItem(draftKey) } }, input)} placeholder={`Message about ${b.ref}`} aria-label={`Message about ${b.ref}`} send-label="Send message" min-rows={1} maxLength={4000} />
        <span className="small muted">Enter sends, Shift+Enter starts a new line.</span>
      </div>
    </div>
  )
}
