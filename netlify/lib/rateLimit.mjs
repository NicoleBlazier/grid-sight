// Best-effort per-instance fixed window. No raw IP addresses stored.
import { createHash } from 'node:crypto'
export function createRateLimiter({
  limit = 60,
  windowMs = 60000,
  maxClients = 4096,
  now = Date.now,
} = {}) {
  const clients = new Map()
  return function check(client) {
    const time = now()
    const key = createHash('sha256').update(client).digest('hex')
    let entry = clients.get(key)
    if (!entry || entry.end <= time) {
      for (const [id, value] of clients) if (value.end <= time) clients.delete(id)
      if (clients.size >= maxClients)
        return {
          allowed: false,
          retryAfter: Math.max(
            1,
            Math.ceil((Math.min(...Array.from(clients.values(), (v) => v.end)) - time) / 1000),
          ),
        }
      entry = { count: 0, end: time + windowMs }
      clients.set(key, entry)
    }
    if (entry.count >= limit)
      return { allowed: false, retryAfter: Math.max(1, Math.ceil((entry.end - time) / 1000)) }
    entry.count++
    return { allowed: true }
  }
}
const check = createRateLimiter()
const globalCheck = createRateLimiter({ limit: 240, maxClients: 1 })
export function withRateLimit(handler, limiter = check, total = globalCheck) {
  return async (event, context) => {
    if (event.httpMethod !== 'GET') return handler(event, context)
    // Netlify-provided connection IP only; never trust arbitrary X-Forwarded-For.
    const ip = event.headers?.['x-nf-client-connection-ip'] || 'unknown'
    const result = limiter(ip)
    const decision = result.allowed ? total('all') : result
    if (!decision.allowed)
      return {
        statusCode: 429,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
          'Retry-After': String(decision.retryAfter),
        },
        body: JSON.stringify({ error: 'Too many requests. Please try again shortly.' }),
      }
    return handler(event, context)
  }
}
