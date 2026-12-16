// Inbox of what happened to the user's bookings. Each entry opens its booking or conversation.
import { useNavigate } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { Page } from '../Frame'
import { useFmt, useMe } from '../lib/session'
import { ErrorState, on, SkeletonRows } from '../lib/ui'

type Row = { id: number; bookingId: number; kind: string; title: string; body: string; href: string; actorName: string | null; readAt: string | null; createdAt: string }

export default function Notifications() {
  const me = useMe()
  const fmt = useFmt()
  const navigate = useNavigate()
  const client = useQueryClient()
  const query = useQuery({ queryKey: ['notifications'], queryFn: ({ signal }) => api<{ rows: Row[] }>('/notifications', { signal }) })
  const rows = query.data?.rows ?? []
  const mark = (ids: (string | number)[], read: boolean) => {
    client.setQueryData<{ rows: Row[] }>(['notifications'], old => (old ? { rows: old.rows.map(r => (ids.map(Number).includes(r.id) ? { ...r, readAt: read ? new Date().toISOString() : null } : r)) } : old))
    return api('/notifications/read', { body: { ids: ids.map(Number), read } }).then(counts => client.setQueryData(['unread'], counts)).catch(() => query.refetch())
  }
  const unread = rows.filter(r => !r.readAt).length
  return (
    <Page title="Notifications" narrow description={`${unread ? `${unread} unread` : 'Nothing unread'} · what happened to ${me.user.role === 'carrier' ? 'your bookings' : 'bookings at the site'} · site time ${me.siteTz}`}>
      {query.isPending ? <SkeletonRows rows={8} height={56} /> : query.error && !query.data ? <ErrorState what="Notifications" error={query.error} retry={() => query.refetch()} /> : (
        <c2-notification-center className="inbox" label="Inbox" group-by="day" lang={fmt.locale}
          notifications={rows.map(r => ({ id: r.id, title: r.title, body: r.body, time: r.createdAt, read: Boolean(r.readAt), href: r.href, avatar: r.actorName ? { name: r.actorName } : undefined }))}
          ref={on({
            'read-change': e => { mark(e.detail.ids, e.detail.read) },
            'notification-click': e => { e.preventDefault(); const n = e.detail.notification; mark([n.id], true); navigate(n.href) }
          })}>
          <c2-status-panel slot="empty" status="neutral" align="start" heading="Nothing new" description={me.user.role === 'carrier' ? 'Confirmations, moves, gate actions and messages about your bookings arrive here.' : 'Requests, cancellations and messages from carriers arrive here.'} />
        </c2-notification-center>
      )}
    </Page>
  )
}
