// In-process fan-out for live updates (server-sent events). One site, about 25 concurrent users: no broker.
import { EventEmitter } from 'node:events'

export type LiveEvent =
  | { type: 'booking'; bookingId: number; carrierId: number; door: number | null; by: string }
  | { type: 'message'; bookingId: number; carrierId: number; message: unknown }
  | { type: 'read'; bookingId: number; userId: string; carrierId: number }
  | { type: 'notification'; userId: string; notification: unknown }
  | { type: 'charges'; carrierId: number | null }

const bus = new EventEmitter()
bus.setMaxListeners(500)

export const publish = (event: LiveEvent) => { bus.emit('event', event) }
export const subscribe = (listener: (event: LiveEvent) => void) => {
  bus.on('event', listener)
  return () => { bus.off('event', listener) }
}
