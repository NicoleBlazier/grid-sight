import type { DemandPoint, ZoneReading } from '../../components/charts/chartTypes'
import { WEATHER_ZONES, type WeatherZone } from '../../components/interactive/weatherZones'
import type { ErcotDay, LiveReading } from './types'

export function centralToday(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Chicago',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const part = (key: string) => parts.find((p) => p.type === key)?.value
  return `${part('year')}-${part('month')}-${part('day')}`
}
export function previousDay(date: string): string {
  const day = new Date(`${date}T00:00:00Z`)
  day.setUTCDate(day.getUTCDate() - 1)
  return day.toISOString().slice(0, 10)
}
export function readingLabel(row: LiveReading): string {
  return `${String(row.hour).padStart(2, '0')}:00${row.dstFlag ? ' (DST flag)' : ''}`
}
function total(
  row: LiveReading,
  selected: readonly WeatherZone[],
  field: 'actual' | 'forecast',
): number | null {
  if (!selected.length) return null
  if (WEATHER_ZONES.every((z) => selected.includes(z.value))) return row[field]
  const values = selected.map((z) => row.zones[z][field])
  if (values.some((v) => v === null)) return null
  return values.reduce<number>((sum, v) => sum + (v ?? 0), 0)
}
export function liveOverview(day: ErcotDay | undefined, selected: readonly WeatherZone[]) {
  const rows = selected.length ? (day?.readings ?? []) : []
  const points: DemandPoint[] = rows.map((row) => ({
    id: row.id,
    label: readingLabel(row),
    actual: total(row, selected, 'actual'),
    forecast: total(row, selected, 'forecast'),
  }))
  const latest = [...points].reverse().find((p) => p.actual !== null)
  const peak = points.reduce<DemandPoint | undefined>(
    (best, p) => (p.actual !== null && (!best || p.actual > (best.actual ?? -Infinity)) ? p : best),
    undefined,
  )
  const lastRow = rows.find((r) => r.id === latest?.id)
  const zones: ZoneReading[] = lastRow
    ? WEATHER_ZONES.filter((z) => selected.includes(z.value)).map((z) => ({
        id: z.value,
        label: z.label,
        ...lastRow.zones[z.value],
      }))
    : []
  const deviations = rows
    .flatMap((row) =>
      WEATHER_ZONES.filter((z) => selected.includes(z.value)).flatMap((z) => {
        const { actual, forecast } = row.zones[z.value]
        if (actual === null || forecast === null || forecast === 0) return []
        return [
          {
            id: `${row.id}-${z.value}`,
            label: z.label,
            hour: readingLabel(row),
            delta: actual - forecast,
            pct: ((actual - forecast) / forecast) * 100,
          },
        ]
      }),
    )
    .sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct))
    .slice(0, 2)
  return { points, latest, peak, zones, deviations }
}
