export async function handle({ event, resolve }) {
  const r = await resolve(event)
  r.headers.set('X-Content-Type-Options', 'nosniff')
  r.headers.set('X-Frame-Options', 'DENY')
  r.headers.set('Referrer-Policy', 'same-origin')
  if (event.url.pathname.startsWith('/api/')) r.headers.set('cache-control', 'no-store')
  if (
    !/^\/(login|holds|proof|trace|settings|account|inbox|api\/.*|health)?$/.test(event.url.pathname) &&
    r.status === 200 &&
    r.headers.get('content-type')?.includes('text/html')
  )
    return new Response(r.body, { status: 404, headers: r.headers })
  return r
}
