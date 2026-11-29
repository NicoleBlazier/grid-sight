import { isDemandDate } from './apiClient'
import { centralToday } from './overview'
import type { DateRange } from '../../components/interactive/DateRangePicker'
export const MAX_RANGE_DAYS = 7
// Seven calendar days including the current Central Time day.
export function forecastMaxDate(today = centralToday()): string {
  const day = new Date(`${today}T00:00:00Z`)
  day.setUTCDate(day.getUTCDate() + 6)
  return day.toISOString().slice(0, 10)
}
export function rangeDates(range: DateRange, max = centralToday()): string[] {
  if (
    !isDemandDate(range.start) ||
    !isDemandDate(range.end) ||
    range.start > range.end ||
    range.end > max
  )
    return []
  const start = Date.parse(`${range.start}T00:00:00Z`)
  const count = (Date.parse(`${range.end}T00:00:00Z`) - start) / 86400000 + 1
  if (!Number.isInteger(count) || count < 1 || count > MAX_RANGE_DAYS) return []
  return Array.from({ length: count }, (_, i) =>
    new Date(start + i * 86400000).toISOString().slice(0, 10),
  )
}
export function rangeLabel(range: DateRange) {
  return range.start === range.end ? range.start : `${range.start} – ${range.end}`
}
