import helmet from 'helmet'
import { log } from '../db.js'
const secure = helmet({
  contentSecurityPolicy: false,
  strictTransportSecurity: false,
})
export async function handle({ event, resolve }) {
  const response = await resolve(event)
  secure(
    event.request,
    {
      setHeader: (k, v) => response.headers.set(k, v),
      removeHeader: (k) => response.headers.delete(k),
    },
    () => {},
  )
  return response
}
export function handleError({ error }) {
  log.error(error)
  return { message: 'Service unavailable. Try again.' }
}
