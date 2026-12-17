export async function api(path, data) {
  const res = await fetch(
    '/api/' + path,
    data === undefined
      ? {}
      : {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        },
  )
  const value = await res.json().catch(() => null)
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('auth'))
      window.dispatchEvent(new Event('expired'))
    throw Error(value?.message || 'Request failed. Please retry.')
  }
  return value
}
