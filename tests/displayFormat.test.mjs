import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  formatRetrieved,
  formatPublication,
  formatSigned,
  formatDemand,
} from '../src/data/live/displayFormat.ts'
test('UTC retrieval uses Central Time in winter and summer', () => {
  assert.match(formatRetrieved('2026-11-29T20:39:30.485Z'), /2:39:30 PM CST/)
  assert.match(formatRetrieved('2026-07-01T20:00:00Z'), /3:00:00 PM CDT/)
})
test('publication retains wall clock without shifting', () => {
  assert.match(formatPublication('2026-11-27T23:30:00'), /11:30 PM CT/)
  assert.match(formatPublication('2026-11-27T23:30:00 (CT source label)'), /11:30 PM CT/)
})
test('rounded zero is unsigned', () => {
  assert.equal(formatSigned(-0.04), '0.0')
  assert.equal(formatSigned(0.04), '0.0')
  assert.equal(formatSigned(0.06), '+0.1')
  assert.equal(formatSigned(-0.06), '−0.1')
})
test('precision and missing dates', () => {
  assert.equal(formatDemand(11683.7), '11,683.70')
  assert.equal(formatRetrieved(null), 'Unavailable')
  assert.equal(formatPublication(undefined), 'Unavailable')
})
