// Live updates over one server-sent-event connection: query invalidation plus listeners for conversations.
import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'

export type LiveEvent = { type: 'booking' | 'message' | 'read' | 'notification' | 'charges'; bookingId?: number; door?: number | null; by?: string; message?: any; notification?: any; userId?: string }
type Handler = (event: LiveEvent) => void
const handlers = new Set<Handler>()
const statusHandlers = new Set<(connected: boolean) => void>()
let connected = true

export function useLive(handler: Handler) {
  const ref = useRef(handler)
  ref.current = handler
  useEffect(() => {
    const h: Handler = event => ref.current(event)
    handlers.add(h)
    return () => { handlers.delete(h) }
  }, [])
}
export function useLiveConnected() {
  const [state, setState] = useState(connected)
  useEffect(() => { statusHandlers.add(setState); setState(connected); return () => { statusHandlers.delete(setState) } }, [])
  return state
}

export function LiveConnection() {
  const client = useQueryClient()
  useEffect(() => {
    let source: EventSource | null = null
    let timer: ReturnType<typeof setTimeout> | undefined
    let closed = false
    let wasDown = false
    const setConnected = (next: boolean) => { if (connected !== next) { connected = next; statusHandlers.forEach(h => h(next)) } }
    const waiting = new Map<string, ReturnType<typeof setTimeout>>()
    const soon = (key: string) => { if (!waiting.has(key)) waiting.set(key, setTimeout(() => { waiting.delete(key); client.invalidateQueries({ queryKey: [key] }) }, 250)) }
    const open = () => {
      source = new EventSource('/api/stream')
      source.addEventListener('ready', () => {
        setConnected(true)
        // After a gap, refetch what may have been missed.
        if (wasDown) { wasDown = false; client.invalidateQueries(); handlers.forEach(h => h({ type: 'read' })) }
      })
      source.addEventListener('live', raw => {
        const event = JSON.parse((raw as MessageEvent).data) as LiveEvent
        if (event.type === 'booking') {
          for (const key of ['bookings', 'planner', 'day', 'overview', 'conversations']) client.invalidateQueries({ queryKey: [key] })
          client.invalidateQueries({ queryKey: ['booking', event.bookingId] })
          client.invalidateQueries({ queryKey: ['history', event.bookingId] })
        } else if (event.type === 'message' || event.type === 'read') {
          // A burst of messages asks for the lists once, not once per message.
          soon('conversations'); soon('unread')
        } else if (event.type === 'notification') {
          client.invalidateQueries({ queryKey: ['notifications'] })
          client.invalidateQueries({ queryKey: ['unread'] })
        } else if (event.type === 'charges') {
          client.invalidateQueries({ queryKey: ['detention'] })
          client.invalidateQueries({ queryKey: ['overview'] })
        }
        handlers.forEach(h => h(event))
      })
      source.onerror = () => {
        source?.close()
        if (closed) return
        wasDown = true
        setConnected(false)
        timer = setTimeout(open, 2000)
      }
    }
    open()
    // The browser knows first when the network is gone: say so at once and reconnect as soon as it is back.
    const offline = () => { clearTimeout(timer); source?.close(); wasDown = true; setConnected(false) }
    const online = () => { clearTimeout(timer); source?.close(); open() }
    window.addEventListener('offline', offline)
    window.addEventListener('online', online)
    return () => { closed = true; clearTimeout(timer); source?.close(); window.removeEventListener('offline', offline); window.removeEventListener('online', online) }
  }, [client])
  return null
}
