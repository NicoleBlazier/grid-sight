const HOUR = 3_600_000
const central = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Chicago',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
function wallTime(ms: number): string {
  const parts = central.formatToParts(new Date(ms))
  const get = (key: string) => parts.find((p) => p.type === key)?.value
  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`
}
export function midnight(date: string): number {
  const base = Date.parse(`${date}T00:00:00Z`)
  if (!Number.isFinite(base) || new Date(base).toISOString().slice(0, 10) !== date)
    throw new Error('Invalid operating date')
  const matches = [5, 6]
    .map((offset) => base + offset * HOUR)
    .filter((ms) => wallTime(ms) === `${date}T00:00`)
  if (matches.length !== 1) throw new Error('Cannot resolve Central Time midnight')
  return matches[0]
}
export function centralDayHours(date: string): number {
  const next = new Date(Date.parse(`${date}T00:00:00Z`) + 24 * HOUR).toISOString().slice(0, 10)
  return (midnight(next) - midnight(date)) / HOUR
}

export function expectedErcotKeys(date: string): string[] {
  const count = centralDayHours(date)
  return Array.from({ length: 24 }, (_, i) => i + 1).flatMap((h) =>
    count === 23 && h === 3 ? [] : count === 25 && h === 2 ? ['2-0', '2-1'] : [`${h}-0`],
  )
}
export function eiaPeriods(date: string): string[] {
  const start = midnight(date)
  return Array.from({ length: centralDayHours(date) }, (_, i) =>
    new Date(start + (i + 1) * HOUR).toISOString().slice(0, 13),
  )
}
export function centralTimestamp(period: string): string {
  const ms = Date.parse(`${period}:00:00Z`)
  const label = wallTime(ms)
  const offset = (Date.parse(`${label}:00Z`) - ms) / HOUR
  return `${label}:00${offset < 0 ? '-' : '+'}${String(Math.abs(offset)).padStart(2, '0')}:00`
}
