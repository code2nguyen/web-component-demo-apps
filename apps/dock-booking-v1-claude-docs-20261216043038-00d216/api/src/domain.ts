// Booking rules that must not be decided in the browser: door overlap, temperature doors, role and company
// scope, gate times, detention. Each action runs in one transaction and publishes its effects after commit.
import { DateTime } from 'luxon'
import nodemailer from 'nodemailer'
import { env } from './env.ts'
import { log, one, pool, q, tx, type Db } from './db.ts'
import { publish, type LiveEvent } from './realtime.ts'
import type { SessionUser } from './auth.ts'

export class AppError extends Error {
  status: number
  code: string
  extra: Record<string, unknown>
  constructor(status: number, code: string, message: string, extra: Record<string, unknown> = {}) {
    super(message)
    this.status = status
    this.code = code
    this.extra = extra
  }
}

export const FREE_MINUTES = 120
export const RATE_PER_HOUR = 60
export const COLD_DOORS = [1, 2, 3, 4]
export const LIVE = ['confirmed', 'arrived', 'at-door']

const camel = (key: string) => key.replace(/_([a-z])/g, (_, c) => c.toUpperCase())
export const toApi = <T = any>(row: Record<string, unknown>): T => Object.fromEntries(Object.entries(row).filter(([k]) => k !== 'search' && k !== 'client_key').map(([k, v]) => [camel(k), v])) as T

export const site = (iso: string | Date) => DateTime.fromJSDate(new Date(iso)).setZone(env.siteTz)
export const clock = (iso: string | Date) => site(iso).toFormat('HH:mm')
export const windowText = (start: string | Date, end: string | Date) => `${site(start).toFormat('ccc d LLL')} ${clock(start)}–${clock(end)}`
export const doorText = (door: number | null) => (door ? `Door ${door}` : 'No door yet')
export const statusWord: Record<string, string> = {
  requested: 'Requested', confirmed: 'Confirmed', arrived: 'In the yard', 'at-door': 'At door', completed: 'Completed', declined: 'Declined', cancelled: 'Cancelled', 'no-show': 'No-show'
}

const SELECT = `SELECT b.*, c.name AS carrier_name FROM bookings b JOIN carriers c ON c.id = b.carrier_id`

export async function loadBooking(id: number, db: Db, lock = false) {
  if (!Number.isInteger(id) || id <= 0 || id > 2147483647) throw new AppError(404, 'not-found', 'No booking with that number.')
  const row = await one(`${SELECT} WHERE b.id = $1${lock ? ' FOR UPDATE OF b' : ''}`, [id], db)
  if (!row) throw new AppError(404, 'not-found', 'No booking with that number.')
  return row
}

export function assertCanSee(user: SessionUser, row: { carrier_id: number }) {
  if (user.role === 'carrier' && row.carrier_id !== user.carrierId) throw new AppError(403, 'other-carrier', 'This booking belongs to another carrier.')
}
export function assertScheduler(user: SessionUser) {
  if (user.role !== 'scheduler') throw new AppError(403, 'schedulers-only', 'This part of Bayline is for site schedulers.')
}

type After = Array<() => void | Promise<void>>

async function history(db: Db, bookingId: number, user: { id: string | null; name: string }, kind: string, summary: string, oldValue: string | null = null, newValue: string | null = null, at?: string) {
  await db.query(`INSERT INTO booking_history (booking_id, actor_id, actor_name, kind, summary, old_value, new_value, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7, coalesce($8::timestamptz, now()))`, [bookingId, user.id, user.name, kind, summary, oldValue, newValue, at ?? null])
}

async function eventLine(db: Db, row: any, user: SessionUser, body: string, after: After) {
  const message = await one(`INSERT INTO messages (booking_id, kind, author_id, author_name, author_side, body) VALUES ($1,'event',$2,$3,$4,$5) RETURNING *`, [row.id, user.id, user.name, user.role === 'carrier' ? 'carrier' : 'site', body], db)
  await db.query(`UPDATE bookings SET last_message_at = now(), last_message = $2, message_count = message_count + 1 WHERE id = $1`, [row.id, body])
  after.push(() => publish({ type: 'message', bookingId: row.id, carrierId: row.carrier_id, message: toApi(message) }))
}

const transport = nodemailer.createTransport({ host: env.smtpHost, port: env.smtpPort, secure: false, ignoreTLS: true })
const escapeHtml = (text: string) => text.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!)

type NotifyKind = 'requested' | 'confirmed' | 'declined' | 'moved' | 'arrived' | 'at-door' | 'completed' | 'cancelled' | 'no-show' | 'message'
const EMAIL_KINDS = new Set(['requested', 'confirmed', 'declined', 'moved'])

// One inbox entry per recipient, an email where the kind has one and the user has not turned it off.
async function notify(db: Db, row: any, actor: SessionUser, kind: NotifyKind, to: 'schedulers' | 'carrier', title: string, body: string, after: After, href?: string) {
  const users = await q(
    to === 'schedulers'
      ? `SELECT u.id, u.email, u.name, s.emails FROM "user" u LEFT JOIN user_settings s ON s.user_id = u.id WHERE u.role = 'scheduler' AND u.id <> $1`
      : `SELECT u.id, u.email, u.name, s.emails FROM "user" u LEFT JOIN user_settings s ON s.user_id = u.id WHERE u.role = 'carrier' AND u."carrierId" = $2 AND u.id <> $1`,
    to === 'schedulers' ? [actor.id] : [actor.id, row.carrier_id], db)
  const link = href ?? `/bookings/${row.id}`
  for (const user of users) {
    const notification = await one(`INSERT INTO notifications (user_id, booking_id, kind, title, body, href, actor_name) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`, [user.id, row.id, kind, title, body, link, actor.name], db)
    after.push(() => publish({ type: 'notification', userId: user.id, notification: toApi(notification) }))
    if (EMAIL_KINDS.has(kind) && user.emails?.[kind] !== false) {
      after.push(() => sendMail(user.email, row, kind, title, body, link))
    }
  }
}

async function sendMail(to: string, row: any, kind: string, title: string, body: string, link: string) {
  const url = `${env.appUrl}${link}`
  const facts = [
    ['Reference', row.ref], ['Carrier', row.carrier_name], ['Window', `${windowText(row.start_at, row.end_at)} (${env.siteTz})`], ['Door', doorText(row.door)],
    ['Status', statusWord[row.status]], ['Load', `${row.load_type[0].toUpperCase()}${row.load_type.slice(1)}, ${row.pallets} pallets`], ['Description', row.description || '—']
  ]
  try {
    await transport.sendMail({
      from: env.mailFrom, to, subject: title,
      headers: { 'X-Bayline-Kind': kind, 'X-Bayline-Booking': row.ref },
      text: `${title}\n${body}\n\n${facts.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nOpen the booking: ${url}\n`,
      html: `<p><strong>${escapeHtml(title)}</strong></p><p>${escapeHtml(body)}</p><table>${facts.map(([k, v]) => `<tr><th align="left">${escapeHtml(k)}</th><td>${escapeHtml(String(v))}</td></tr>`).join('')}</table><p><a href="${escapeHtml(url)}">Open the booking</a></p>`
    })
  } catch (error) {
    log.error({ err: error, to, kind }, 'email not sent')
  }
}

const run = async (after: After) => { for (const fn of after) await fn() }
const changed = (row: any, user: SessionUser, after: After) => after.push(() => publish({ type: 'booking', bookingId: row.id, carrierId: row.carrier_id, door: row.door, by: user.name }))

// Door rules shared by confirm and move. Throws 422 for the temperature rule and 409 naming the booking in the way.
async function assertDoorFree(db: Db, row: any, door: number, startAt: string, endAt: string) {
  if (row.load_type !== 'ambient' && !COLD_DOORS.includes(door)) {
    throw new AppError(422, 'temperature-door', `Door ${door} is an ambient door. ${row.load_type === 'frozen' ? 'Frozen' : 'Chilled'} loads go to doors 1–4. Pick one of those.`)
  }
  const clash = await one(`SELECT id, ref, start_at, end_at FROM bookings WHERE door = $1 AND id <> $2 AND status = ANY($5) AND tstzrange(start_at, end_at) && tstzrange($3::timestamptz, $4::timestamptz) ORDER BY start_at LIMIT 1`, [door, row.id, startAt, endAt, LIVE], db)
  if (clash) throw conflict(door, clash)
}
const conflict = (door: number, clash: any) => new AppError(409, 'door-taken', `Door ${door} is taken ${clock(clash.start_at)}–${clock(clash.end_at)} by ${clash.ref}. Pick another time or door.`, { conflictWith: { id: clash.id, ref: clash.ref } })

async function guardOverlap<T>(work: () => Promise<T>, door: number | null): Promise<T> {
  try { return await work() } catch (error: any) {
    if (error?.code === '23P01') throw new AppError(409, 'door-taken', `Door ${door} was taken for that time a moment ago. Pick another time or door.`)
    throw error
  }
}

const CHECKLISTS: Record<string, string[]> = {
  ambient: ['Check seal against paperwork', 'Count pallets against the order', 'Inspect wrap and labels', 'Sign the CMR'],
  chilled: ['Check seal against paperwork', 'Probe product temperature (2–6 °C)', 'Record reefer set point', 'Count pallets against the order', 'Sign the CMR'],
  frozen: ['Check seal against paperwork', 'Probe product temperature (−18 °C or colder)', 'Record reefer set point', 'Door open no longer than 20 minutes', 'Count pallets against the order', 'Sign the CMR']
}

export type BookingInput = {
  carrierId?: number; direction: string; loadType: string; startAt: string; durationMinutes: number; pallets: number; weightKg?: number | null
  containerNo?: string | null; plate?: string | null; po?: string | null; description?: string; notes?: string; attributes?: { name: string; value: string }[]
  door?: number | null; clientKey?: string | null; version?: number
}

const endOf = (input: BookingInput) => new Date(new Date(input.startAt).getTime() + input.durationMinutes * 60000).toISOString()

export async function createBooking(user: SessionUser, input: BookingInput) {
  const carrierId = user.role === 'carrier' ? user.carrierId! : input.carrierId
  if (!carrierId) throw new AppError(422, 'validation', 'Choose the carrier company.', { fields: { carrierId: 'Choose the carrier company.' } })
  if (input.clientKey) {
    const existing = await one(`SELECT id FROM bookings WHERE client_key = $1`, [input.clientKey])
    if (existing) return getBooking(user, existing.id)
  }
  const after: After = []
  const door = user.role === 'scheduler' ? input.door ?? null : null
  const id = await guardOverlap(() => tx(async db => {
    const status = door ? 'confirmed' : 'requested'
    let ref = ''
    for (let attempt = 0; attempt < 20 && !ref; attempt++) {
      const candidate = `BK-${String(100000 + Math.floor(Math.random() * 900000))}`
      if (!(await one(`SELECT 1 FROM bookings WHERE ref = $1`, [candidate], db))) ref = candidate
    }
    const draft = { id: 0, load_type: input.loadType }
    const endAt = endOf(input)
    if (door) await assertDoorFree(db, draft, door, input.startAt, endAt)
    const inserted = await one(
      `INSERT INTO bookings (ref, client_key, carrier_id, direction, load_type, status, door, start_at, end_at, pallets, weight_kg, container_no, plate, po, description, notes, attributes, created_by, updated_by_name)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19) RETURNING id`,
      [ref, input.clientKey ?? null, carrierId, input.direction, input.loadType, status, door, input.startAt, endAt, input.pallets, input.weightKg ?? null, input.containerNo || null, input.plate || null, input.po || null,
        input.description ?? '', input.notes ?? '', JSON.stringify(input.attributes ?? []), user.id, user.name], db)
    const row = await loadBooking(inserted!.id, db)
    let position = 0
    for (const label of CHECKLISTS[input.loadType]) await db.query(`INSERT INTO checklist_items (booking_id, label, position) VALUES ($1,$2,$3)`, [row.id, label, position++])
    await history(db, row.id, user, 'requested', door ? `Created and confirmed on door ${door}` : 'Requested', null, `${windowText(row.start_at, row.end_at)}, ${doorText(row.door)}`)
    if (user.role === 'carrier') {
      await notify(db, row, user, 'requested', 'schedulers', `${row.ref} requested by ${row.carrier_name}`, `${windowText(row.start_at, row.end_at)}, ${row.load_type}, ${row.pallets} pallets. Waiting for a door.`, after)
    } else {
      await notify(db, row, user, door ? 'confirmed' : 'requested', 'carrier', door ? `${row.ref} confirmed on door ${door}` : `${row.ref} requested for you by the site`, `${windowText(row.start_at, row.end_at)}, ${doorText(row.door)}.`, after)
    }
    changed(row, user, after)
    return row.id as number
  }), door)
  await run(after)
  return getBooking(user, id)
}

export async function getBooking(user: SessionUser, id: number) {
  const row = await loadBooking(id, pool)
  assertCanSee(user, row)
  const checklist = await q(`SELECT id, label, done FROM checklist_items WHERE booking_id = $1 ORDER BY position, id`, [id])
  const charge = await one(`SELECT id, amount, hours_over, settled_at FROM charges WHERE booking_id = $1 ORDER BY id LIMIT 1`, [id])
  return { ...toApi(row), checklist, charge: charge ? toApi(charge) : null, can: permissions(user, row) }
}

export function permissions(user: SessionUser, row: any) {
  const scheduler = user.role === 'scheduler'
  const s = row.status
  return {
    edit: scheduler ? !['completed'].includes(s) : s === 'requested',
    confirm: scheduler && s === 'requested',
    decline: scheduler && s === 'requested',
    cancel: scheduler ? ['requested', 'confirmed'].includes(s) : ['requested', 'confirmed'].includes(s),
    move: scheduler && ['requested', 'confirmed'].includes(s),
    arrive: scheduler && s === 'confirmed',
    toDoor: scheduler && s === 'arrived',
    complete: scheduler && ['arrived', 'at-door'].includes(s),
    noShow: scheduler && s === 'confirmed',
    checklist: scheduler
  }
}

export async function updateBooking(user: SessionUser, id: number, input: BookingInput) {
  const after: After = []
  await tx(async db => {
    const row = await loadBooking(id, db, true)
    assertCanSee(user, row)
    if (!permissions(user, row).edit) throw new AppError(403, 'not-editable', user.role === 'carrier' ? `${row.ref} is ${statusWord[row.status].toLowerCase()}. Carriers change a booking only while it is a request; message the site instead.` : `${row.ref} is completed and can no longer be changed.`)
    if (input.version && input.version !== row.version) {
      throw new AppError(409, 'stale', `${row.ref} was changed by ${row.updated_by_name ?? 'someone else'} while you were editing. Your text is kept; review the current version and apply your change again.`, { changedBy: row.updated_by_name, current: toApi(row) })
    }
    const endAt = endOf(input)
    const next: Record<string, unknown> = {
      direction: input.direction, load_type: input.loadType, start_at: new Date(input.startAt).toISOString(), end_at: endAt, pallets: input.pallets, weight_kg: input.weightKg ?? null,
      container_no: input.containerNo || null, plate: input.plate || null, po: input.po || null, description: input.description ?? '', notes: input.notes ?? '', attributes: JSON.stringify(input.attributes ?? [])
    }
    if (user.role === 'scheduler' && input.carrierId) next.carrier_id = input.carrierId
    if (row.door && LIVE.includes(row.status)) await assertDoorFree(db, { ...row, load_type: input.loadType }, row.door, input.startAt, endAt)
    const labels: Record<string, string> = { direction: 'Direction', load_type: 'Load type', pallets: 'Pallets', weight_kg: 'Gross weight', container_no: 'Container', plate: 'Plate', po: 'Purchase order', description: 'Description', notes: 'Notes', carrier_id: 'Carrier', attributes: 'Load attributes' }
    for (const [key, label] of Object.entries(labels)) {
      if (!(key in next)) continue
      const before = key === 'attributes' ? JSON.stringify(row.attributes) : row[key]
      if (String(before ?? '') !== String(next[key] ?? '')) {
        const show = (v: unknown) => (key === 'attributes' ? (JSON.parse(String(v || '[]')) as any[]).map(a => `${a.name}: ${a.value}`).join('; ') : String(v ?? '')) || '—'
        await history(db, id, user, 'edited', `${label} changed`, show(before), show(next[key]))
      }
    }
    const windowChanged = new Date(row.start_at).getTime() !== new Date(input.startAt).getTime() || new Date(row.end_at).getTime() !== new Date(endAt).getTime()
    if (windowChanged) await history(db, id, user, 'edited', 'Window changed', windowText(row.start_at, row.end_at), windowText(input.startAt, endAt))
    const keys = Object.keys(next)
    await db.query(`UPDATE bookings SET ${keys.map((k, i) => `${k} = $${i + 2}`).join(', ')}, version = version + 1, updated_at = now(), updated_by_name = $${keys.length + 2} WHERE id = $1`, [id, ...keys.map(k => next[k]), user.name])
    changed({ ...row, carrier_id: next.carrier_id ?? row.carrier_id }, user, after)
  })
  await run(after)
  return getBooking(user, id)
}

type ActionInput = { door?: number | null; startAt?: string; endAt?: string; reason?: string; force?: boolean }

// Every status change and move of a booking. The row is locked, so a double submit or two schedulers
// acting at once produce exactly one change and a clear refusal for the other.
export async function act(user: SessionUser, id: number, action: string, input: ActionInput = {}) {
  const after: After = []
  let door: number | null = input.door ?? null
  await guardOverlap(() => tx(async db => {
    const row = await loadBooking(id, db, true)
    assertCanSee(user, row)
    door = input.door ?? row.door
    const can = permissions(user, row) as Record<string, boolean>
    const allowed = { confirm: can.confirm, decline: can.decline, cancel: can.cancel, move: can.move, arrive: can.arrive, 'to-door': can.toDoor, complete: can.complete, 'no-show': can.noShow }[action]
    if (allowed === undefined) throw new AppError(404, 'not-found', 'Unknown action.')
    if (user.role !== 'scheduler' && action !== 'cancel') assertScheduler(user)
    if (!allowed) {
      if (action === 'confirm' && row.status === 'confirmed') throw new AppError(409, 'already-confirmed', `${row.updated_by_name ?? 'Another scheduler'} already confirmed ${row.ref} on door ${row.door}. Nothing was changed.`, { current: toApi(row) })
      // A repeated tap on a gate action is answered with the current state, not applied twice.
      throw new AppError(409, 'wrong-status', `${row.ref} is ${statusWord[row.status].toLowerCase()}; this action no longer applies.`, { current: toApi(row) })
    }
    const set = async (fields: Record<string, unknown>) => {
      const keys = Object.keys(fields)
      await db.query(`UPDATE bookings SET ${keys.map((k, i) => `${k} = $${i + 2}`).join(', ')}, version = version + 1, updated_at = now(), updated_by_name = $${keys.length + 2} WHERE id = $1`, [id, ...keys.map(k => fields[k]), user.name])
      Object.assign(row, fields)
    }
    const oldWindow = `${windowText(row.start_at, row.end_at)}, ${doorText(row.door)}`
    if (action === 'confirm') {
      if (!input.door) throw new AppError(422, 'validation', 'Choose a door.')
      const startAt = input.startAt ?? row.start_at, endAt = input.endAt ?? row.end_at
      await assertDoorFree(db, row, input.door, startAt, endAt)
      await set({ status: 'confirmed', door: input.door, start_at: new Date(startAt).toISOString(), end_at: new Date(endAt).toISOString() })
      const now = `${windowText(row.start_at, row.end_at)}, ${doorText(row.door)}`
      await history(db, id, user, 'confirmed', `Confirmed on door ${row.door}`, oldWindow, now)
      await eventLine(db, row, user, `Confirmed: ${now}`, after)
      await notify(db, row, user, 'confirmed', 'carrier', `${row.ref} confirmed on door ${row.door}`, `${windowText(row.start_at, row.end_at)}, door ${row.door}. Status: confirmed.`, after)
    } else if (action === 'decline') {
      const reason = (input.reason ?? '').trim()
      if (!reason) throw new AppError(422, 'validation', 'Give the carrier a reason.', { fields: { reason: 'Give the carrier a reason.' } })
      await set({ status: 'declined', decline_reason: reason })
      await history(db, id, user, 'declined', 'Declined', null, reason)
      await eventLine(db, row, user, `Declined: ${reason}`, after)
      await notify(db, row, user, 'declined', 'carrier', `${row.ref} declined`, reason, after)
    } else if (action === 'cancel') {
      await set({ status: 'cancelled' })
      await history(db, id, user, 'cancelled', 'Cancelled', oldWindow, null)
      await eventLine(db, row, user, `Cancelled by ${user.name}`, after)
      await notify(db, row, user, 'cancelled', user.role === 'carrier' ? 'schedulers' : 'carrier', `${row.ref} cancelled`, `${row.carrier_name}, ${oldWindow}.`, after)
    } else if (action === 'move') {
      const startAt = input.startAt ?? row.start_at, endAt = input.endAt ?? row.end_at
      const target = input.door === undefined ? row.door : input.door
      if (target) await assertDoorFree(db, row, target, startAt, endAt)
      const fields: Record<string, unknown> = { start_at: new Date(startAt).toISOString(), end_at: new Date(endAt).toISOString(), door: target }
      if (row.status === 'requested' && target) fields.status = 'confirmed'
      await set(fields)
      const now = `${windowText(row.start_at, row.end_at)}, ${doorText(row.door)}`
      await history(db, id, user, 'moved', 'Moved', oldWindow, now)
      await eventLine(db, row, user, `Moved: ${now}`, after)
      await notify(db, row, user, 'moved', 'carrier', `${row.ref} moved to ${windowText(row.start_at, row.end_at)}`, `${windowText(row.start_at, row.end_at)}, ${doorText(row.door).toLowerCase()}. Status: ${statusWord[row.status].toLowerCase()}.`, after)
    } else if (action === 'arrive') {
      await set({ status: 'arrived', arrived_at: new Date().toISOString() })
      await history(db, id, user, 'arrived', 'Arrived at the gate', null, clock(row.arrived_at))
      await eventLine(db, row, user, `Arrived at the gate ${clock(row.arrived_at)}`, after)
      await notify(db, row, user, 'arrived', 'carrier', `${row.ref} arrived at the gate`, `Checked in ${clock(row.arrived_at)} by ${user.name}.`, after)
    } else if (action === 'to-door') {
      await set({ status: 'at-door', at_door_at: new Date().toISOString() })
      await history(db, id, user, 'at-door', `Sent to door ${row.door}`, null, clock(row.at_door_at))
      await eventLine(db, row, user, `At door ${row.door} since ${clock(row.at_door_at)}`, after)
    } else if (action === 'complete') {
      const open = await one(`SELECT count(*)::int AS n FROM checklist_items WHERE booking_id = $1 AND NOT done`, [id], db)
      if (open!.n > 0 && !input.force) throw new AppError(409, 'open-checklist', `${open!.n} checklist ${open!.n === 1 ? 'item is' : 'items are'} still open on ${row.ref}.`, { open: open!.n })
      const completedAt = new Date()
      await set({ status: 'completed', completed_at: completedAt.toISOString() })
      await history(db, id, user, 'completed', 'Completed', null, clock(completedAt))
      await eventLine(db, row, user, `Completed ${clock(completedAt)}`, after)
      await notify(db, row, user, 'completed', 'carrier', `${row.ref} completed`, `Left the site ${clock(completedAt)}.`, after)
      const base = Math.max(new Date(row.start_at).getTime(), new Date(row.arrived_at ?? row.start_at).getTime())
      const overMs = completedAt.getTime() - (base + FREE_MINUTES * 60000)
      if (overMs > 0) {
        const hours = Math.ceil(overMs / 3600000)
        await db.query(`INSERT INTO charges (booking_id, carrier_id, booking_ref, raised_at, hours_over, amount) VALUES ($1,$2,$3,now(),$4,$5)`, [id, row.carrier_id, row.ref, hours, hours * RATE_PER_HOUR])
        await history(db, id, user, 'charge', 'Detention charge raised', null, `${hours} h over, € ${(hours * RATE_PER_HOUR).toFixed(2)}`)
        after.push(() => publish({ type: 'charges', carrierId: row.carrier_id }))
      }
    } else if (action === 'no-show') {
      await set({ status: 'no-show' })
      await history(db, id, user, 'no-show', 'Marked no-show', null, null)
      await eventLine(db, row, user, 'Marked no-show', after)
      await notify(db, row, user, 'no-show', 'carrier', `${row.ref} marked no-show`, `The truck did not arrive for ${windowText(row.start_at, row.end_at)}.`, after)
    }
    changed(row, user, after)
  }), door)
  await run(after)
  return getBooking(user, id)
}

export async function freeDoors(id: number, startAt: string, endAt: string) {
  const row = await loadBooking(id, pool)
  const taken = await q(`SELECT DISTINCT door FROM bookings WHERE door IS NOT NULL AND id <> $1 AND status = ANY($4) AND tstzrange(start_at, end_at) && tstzrange($2::timestamptz, $3::timestamptz)`, [id, startAt, endAt, LIVE])
  const busy = new Set(taken.map(r => r.door))
  const candidates = row.load_type === 'ambient' ? [5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3, 4] : COLD_DOORS
  return candidates.filter(door => !busy.has(door)).sort((a, b) => a - b)
}

export async function checklistChange(user: SessionUser, bookingId: number, change: { add?: string; itemId?: number; label?: string; done?: boolean; remove?: boolean }) {
  assertScheduler(user)
  const after: After = []
  await tx(async db => {
    const row = await loadBooking(bookingId, db, true)
    if (change.add !== undefined) {
      const label = change.add.trim().slice(0, 300)
      if (!label) throw new AppError(422, 'validation', 'Name the checklist item.')
      await db.query(`INSERT INTO checklist_items (booking_id, label, position) VALUES ($1,$2,(SELECT coalesce(max(position),0)+1 FROM checklist_items WHERE booking_id = $1))`, [bookingId, label])
      await history(db, bookingId, user, 'checklist', 'Checklist item added', null, label)
    } else {
      const item = await one(`SELECT * FROM checklist_items WHERE id = $1 AND booking_id = $2`, [change.itemId, bookingId], db)
      if (!item) throw new AppError(404, 'not-found', 'That checklist item is gone.')
      if (change.remove) {
        await db.query(`DELETE FROM checklist_items WHERE id = $1`, [item.id])
        await history(db, bookingId, user, 'checklist', 'Checklist item removed', item.label, null)
      } else {
        if (change.label !== undefined && change.label.trim() && change.label.trim() !== item.label) {
          await db.query(`UPDATE checklist_items SET label = $2 WHERE id = $1`, [item.id, change.label.trim().slice(0, 300)])
          await history(db, bookingId, user, 'checklist', 'Checklist item renamed', item.label, change.label.trim())
        }
        if (change.done !== undefined && change.done !== item.done) {
          await db.query(`UPDATE checklist_items SET done = $2 WHERE id = $1`, [item.id, change.done])
          await history(db, bookingId, user, 'checklist', change.done ? 'Checklist item ticked' : 'Checklist item reopened', null, item.label)
        }
      }
    }
    changed(row, user, after)
  })
  await run(after)
  return q(`SELECT id, label, done FROM checklist_items WHERE booking_id = $1 ORDER BY position, id`, [bookingId])
}

export async function postMessage(user: SessionUser, bookingId: number, body: string, clientId: string | null) {
  const after: After = []
  const message = await tx(async db => {
    const row = await loadBooking(bookingId, db, true)
    assertCanSee(user, row)
    if (clientId) {
      const existing = await one(`SELECT * FROM messages WHERE client_id = $1`, [clientId], db)
      if (existing) return existing
    }
    const inserted = await one(`INSERT INTO messages (booking_id, kind, author_id, author_name, author_side, body, client_id) VALUES ($1,'message',$2,$3,$4,$5,$6) RETURNING *`, [bookingId, user.id, user.name, user.role === 'carrier' ? 'carrier' : 'site', body, clientId], db)
    await db.query(`UPDATE bookings SET last_message_at = now(), last_message = $2, message_count = message_count + 1 WHERE id = $1`, [bookingId, body.slice(0, 200)])
    await db.query(`INSERT INTO conversation_reads (user_id, booking_id, last_read_id) VALUES ($1,$2,$3) ON CONFLICT (user_id, booking_id) DO UPDATE SET last_read_id = EXCLUDED.last_read_id`, [user.id, bookingId, inserted!.id])
    after.push(() => publish({ type: 'message', bookingId, carrierId: row.carrier_id, message: toApi(inserted!) }))
    const preview = body.length > 120 ? `${body.slice(0, 117)}…` : body
    await notify(db, row, user, 'message', user.role === 'carrier' ? 'schedulers' : 'carrier', `${user.name} wrote about ${row.ref}`, preview, after, `/messages/${bookingId}`)
    return inserted!
  })
  await run(after)
  return toApi(message)
}

export const liveVisible = (user: SessionUser, event: LiveEvent) => {
  if (event.type === 'notification' || event.type === 'read') return event.userId === user.id
  if (user.role === 'scheduler') return true
  return 'carrierId' in event && event.carrierId === user.carrierId
}
