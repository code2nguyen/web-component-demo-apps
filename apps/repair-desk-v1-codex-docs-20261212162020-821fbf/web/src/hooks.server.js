import { log } from '#lib/server/db.mjs'
export async function handle({ event, resolve }) {
  const response = await resolve(event)
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('Referrer-Policy', 'same-origin')
  response.headers.set('Cache-Control', 'no-store')
  log.info({ path: event.url.pathname, status: response.status })
  return response
}
export function handleError({ error }) {
  log.error({ err: error })
  return { message: 'Workshop unavailable. Please try again.' }
}
