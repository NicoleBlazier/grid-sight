// Best-effort per-instance cache; never stores failed HTTP responses.
export function createResponseCache({ maxEntries = 64, now = Date.now } = {}) {
  const entries = new Map()
  const pending = new Map()
  const tagged = (response, status) => ({
    ...response,
    headers: { ...response.headers, 'X-GridSight-Cache': status },
  })
  return async function cached(key, ttl, load) {
    const hit = entries.get(key)
    if (hit && hit.expires > now()) {
      entries.delete(key)
      entries.set(key, hit)
      return tagged(hit.response, 'HIT')
    }
    entries.delete(key)
    if (pending.has(key)) return tagged(await pending.get(key), 'COALESCED')
    const task = Promise.resolve()
      .then(load)
      .then((response) => {
        if (response.statusCode === 200) {
          const body = JSON.parse(response.body)
          // Empty or incomplete EIA data is retried sooner, as are empty ERCOT reports.
          const duration =
            body.recordCount === 0 || body.coverage === 'partial-periods'
              ? Math.min(ttl, 30000)
              : ttl
          entries.set(key, { response, expires: now() + duration })
          while (entries.size > maxEntries) entries.delete(entries.keys().next().value)
        }
        return response
      })
    pending.set(key, task)
    try {
      return tagged(await task, 'MISS')
    } finally {
      pending.delete(key)
    }
  }
}
export const responseCache = createResponseCache()
