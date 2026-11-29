import test from 'node:test'
import assert from 'node:assert/strict'
import {
  pollingInterval,
  retryAfterMs,
  recordRateLimit,
  cooldownRemaining,
  refreshInterval,
} from '../src/data/live/refreshPolicy.ts'
const today = '2026-11-29'
test('historical and EIA data do not poll', () => {
  assert.equal(pollingInterval('ERCOT', ['2026-11-28'], today), false)
  assert.equal(pollingInterval('EIA', [today], today), false)
  assert.equal(pollingInterval('ERCOT', [], today), false)
})
test('today and mixed ranges poll every five minutes; future-only every minute', () => {
  assert.equal(pollingInterval('ERCOT', [today], today), 300000)
  assert.equal(pollingInterval('ERCOT', ['2026-11-28', today, '2026-11-30'], today), 300000)
  assert.equal(pollingInterval('ERCOT', ['2026-11-30'], today), 60000)
})
test('Retry-After accepts seconds, HTTP date and safe fallback', () => {
  assert.equal(retryAfterMs('120', 0), 120000)
  assert.equal(retryAfterMs('Thu, 01 Jan 1970 00:02:00 GMT', 0), 120000)
  assert.equal(retryAfterMs(null, 0), 60000)
  assert.equal(retryAfterMs('invalid', 0), 60000)
})
test('shared cooldown never shortens and polling respects it', () => {
  const now = Date.now()
  recordRateLimit('600', now)
  recordRateLimit('1', now)
  assert.equal(cooldownRemaining(now), 600000)
  assert.equal(cooldownRemaining(now + 600000), 0)
  assert.ok(refreshInterval('ERCOT', ['2026-11-30'], today) > 590000)
  assert.equal(refreshInterval('EIA', [today], today), false)
})
