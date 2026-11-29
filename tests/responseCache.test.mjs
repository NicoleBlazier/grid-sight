import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createResponseCache } from '../netlify/lib/responseCache.mjs'
const response = (statusCode = 200, recordCount = 24) => ({
  statusCode,
  headers: { 'Cache-Control': 'no-store' },
  body: JSON.stringify({ recordCount, retrievedAt: 'original' }),
})
test('hits, expiry, timestamp preservation and separate keys', async () => {
  let time = 0,
    calls = 0
  const cache = createResponseCache({ now: () => time })
  const load = async () => {
    calls++
    return response()
  }
  const first = await cache('a', 100, load)
  assert.equal(first.headers['X-GridSight-Cache'], 'MISS')
  const second = await cache('a', 100, load)
  assert.equal(second.headers['X-GridSight-Cache'], 'HIT')
  assert.equal(second.body, first.body)
  assert.equal(calls, 1)
  time = 100
  await cache('a', 100, load)
  await cache('b', 100, load)
  assert.equal(calls, 3)
})
test('concurrent requests coalesce and failures are not cached', async () => {
  let calls = 0
  const cache = createResponseCache()
  const load = async () => {
    calls++
    return response()
  }
  const results = await Promise.all([cache('a', 100, load), cache('a', 100, load)])
  assert.equal(calls, 1)
  assert.equal(results[1].headers['X-GridSight-Cache'], 'COALESCED')
  const fail = async () => {
    calls++
    return response(502)
  }
  await cache('b', 100, fail)
  await cache('b', 100, fail)
  assert.equal(calls, 3)
})
test('bounded entries and short empty response TTL', async () => {
  let time = 0
  const cache = createResponseCache({ maxEntries: 1, now: () => time })
  const load = async () => response(200, 0)
  await cache('a', 60000, load)
  time = 30000
  assert.equal((await cache('a', 60000, load)).headers['X-GridSight-Cache'], 'MISS')
  await cache('b', 60000, load)
  assert.equal((await cache('a', 60000, load)).headers['X-GridSight-Cache'], 'MISS')
})
