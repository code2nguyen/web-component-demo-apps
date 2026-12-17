export async function api(path, body) {
  let r = await fetch(
    '/api/' + path,
    body
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
      : {},
  )
  let data = await r.json().catch(() => ({}))
  if (!r.ok)
    throw Object.assign(new Error(data.message || 'Press desk offline. Try again.'), { status: r.status })
  return data
}
export function events(el, handlers) {
  for (const [name, handler] of Object.entries(handlers)) el.addEventListener(name, handler)
}
