import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRateLimiter, withRateLimit } from '../netlify/lib/rateLimit.mjs'
test('limit, isolation and expiry', () => {
  let time = 0
  const check = createRateLimiter({ limit: 2, now: () => time })
  assert.ok(check('a').allowed)
  assert.ok(check('a').allowed)
  assert.deepEqual(check('a'), { allowed: false, retryAfter: 60 })
  assert.ok(check('b').allowed)
  time = 60000
  assert.ok(check('a').allowed)
})
test('bounded client map rejects new clients until expiry', () => {
  let time = 0
  const check = createRateLimiter({ maxClients: 1, now: () => time })
  assert.ok(check('a').allowed)
  assert.equal(check('b').allowed, false)
  time = 60000
  assert.ok(check('b').allowed)
})
test('handler returns 429 without calling upstream', async () => {
  let calls = 0
  const handler = withRateLimit(
    async () => ({ statusCode: 200, body: String(++calls) }),
    createRateLimiter({ limit: 1 }),
    createRateLimiter(),
  )
  const event = { httpMethod: 'GET', headers: { 'x-nf-client-connection-ip': 'test' } }
  assert.equal((await handler(event)).statusCode, 200)
  const response = await handler(event)
  assert.equal(response.statusCode, 429)
  assert.ok(Number(response.headers['Retry-After']) > 0)
  assert.equal(calls, 1)
})
test('global cap blocks distinct clients', async () => {
  const handler = withRateLimit(
    async () => ({ statusCode: 200 }),
    createRateLimiter(),
    createRateLimiter({ limit: 1 }),
  )
  assert.equal(
    (await handler({ httpMethod: 'GET', headers: { 'x-nf-client-connection-ip': 'a' } }))
      .statusCode,
    200,
  )
  assert.equal(
    (await handler({ httpMethod: 'GET', headers: { 'x-nf-client-connection-ip': 'b' } }))
      .statusCode,
    429,
  )
})
