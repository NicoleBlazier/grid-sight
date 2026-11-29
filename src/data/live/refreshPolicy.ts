const MINUTE = 60_000
export function pollingInterval(
  source: 'ERCOT' | 'EIA',
  dates: readonly string[],
  today: string,
): number | false {
  if (source === 'EIA' || !dates.length || !dates.some((date) => date >= today)) return false
  // Mixed ranges refresh at the slower cadence to reduce redundant historical requests.
  return dates.every((date) => date > today) ? MINUTE : 5 * MINUTE
}
export function retryAfterMs(header: string | null, now = Date.now()): number {
  if (header && /^\d+$/.test(header.trim())) {
    const seconds = Number(header.trim())
    if (Number.isFinite(seconds)) return Math.max(1000, seconds * 1000)
  }
  if (header) {
    const date = Date.parse(header)
    if (Number.isFinite(date)) return Math.max(1000, date - now)
  }
  return MINUTE
}
let blockedUntil = 0
export function recordRateLimit(header: string | null, now = Date.now()): void {
  blockedUntil = Math.max(blockedUntil, now + retryAfterMs(header, now))
}
export function cooldownRemaining(now = Date.now()): number {
  return Math.max(0, blockedUntil - now)
}
export function refreshInterval(
  source: 'ERCOT' | 'EIA',
  dates: readonly string[],
  today: string,
): number | false {
  const interval = pollingInterval(source, dates, today)
  return interval === false
    ? false
    : Math.min(2_147_483_647, Math.max(interval, cooldownRemaining()))
}
