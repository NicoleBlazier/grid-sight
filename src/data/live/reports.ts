import { centralDayHours, expectedErcotKeys, centralTimestamp } from './timeCoverage'
import { WEATHER_ZONES, type WeatherZone } from '../../components/interactive/weatherZones'
import { liveOverview, readingLabel } from './overview'
import { eiaPoints, liveDemandRows } from './demand'
import type { ErcotDay, EiaDay, ReportRow, ReportSource, Granularity } from './types'

export interface LiveReportRow extends ReportRow {
  source: 'ERCOT' | 'EIA'
  publication: string | null
  periodConvention: string
  retrievedAt: string
  stale: boolean
}
// Resolve only unambiguous Central Time hour endings. Never guess on DST transitions.
function centralEnd(date: string, hour: number): string {
  const local = new Date(`${date}T00:00:00Z`)
  local.setUTCHours(hour)
  const label = local.toISOString().slice(0, 16)
  const formatter = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Chicago',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
  const matches = [5, 6].filter(
    (offset) =>
      formatter.format(new Date(local.getTime() + offset * 3600000)).replace(' ', 'T') === label,
  )
  return matches.length === 1 ? `${label}:00-0${matches[0]}:00` : ''
}
export function liveReportRows(
  day: ErcotDay | EiaDay | undefined,
  zones: readonly WeatherZone[],
  granularity: Granularity,
  stale: boolean,
): LiveReportRow[] {
  if (!day) return []
  if (day.source === 'EIA')
    return liveDemandRows(
      eiaPoints(day),
      day.date,
      granularity,
      'history-eia',
      day.readings.length === centralDayHours(day.date),
    ).map((r) => ({
      ...r,
      period: granularity === 'daily' ? day.date : `${day.date} HE ${r.label}`,
      timestamp: granularity === 'hourly' ? centralTimestamp(r.id) : '',
      scope: 'ERCOT system',
      source: 'EIA',
      publication: null,
      periodConvention: 'EIA UTC hour ending converted to CT',
      retrievedAt: day.retrievedAt,
      stale,
    }))
  const all = WEATHER_ZONES.map((z) => z.value)
  const scopes = [
    ...(all.every((z) => zones.includes(z)) ? [{ label: 'ERCOT system', zones: all }] : []),
    ...WEATHER_ZONES.filter((z) => zones.includes(z.value)).map((z) => ({
      label: z.label,
      zones: [z.value],
    })),
  ]
  const keys = new Set(day.readings.map((r) => `${r.hour}-${r.dstFlag ? 1 : 0}`))
  const expected = expectedErcotKeys(day.date)
  const normal = keys.size === expected.length && expected.every((k) => keys.has(k))
  return scopes
    .flatMap((scope, i) =>
      liveDemandRows(
        liveOverview(day, scope.zones).points,
        day.date,
        granularity,
        'comparison',
        normal,
      ).map((r) => {
        const original = day.readings.find((x) => x.id === r.id)
        const timestamp =
          granularity === 'hourly' &&
          centralDayHours(day.date) === 24 &&
          original &&
          !original.dstFlag
            ? centralEnd(day.date, original.hour)
            : ''
        return {
          ...r,
          id: `${i}-${r.id}`,
          period:
            granularity === 'daily'
              ? day.date
              : `${day.date} HE ${original ? readingLabel(original) : r.label}`,
          timestamp,
          scope: scope.label,
          order: r.order * scopes.length + i,
          source: 'ERCOT' as const,
          publication: day.forecastPublication,
          periodConvention: 'ERCOT operating day / hour ending CT',
          retrievedAt: day.actualRetrievedAt,
          stale,
        }
      }),
    )
    .sort((a, b) => a.order - b.order)
}
const cell = (value: string | number | boolean | null) =>
  value === null ? '' : `"${String(value).replace(/"/g, '""')}"`
export function liveReportCSV(rows: readonly LiveReportRow[], granularity: Granularity): string {
  const header = [
    'operating_period',
    'period_end_ct',
    'scope',
    'granularity',
    'actual_mw',
    'forecast_mw',
    'variance_percent',
    'quality',
    'source',
    'forecast_publication',
    'sample',
    'stale',
    'period_convention',
    'retrieved_at',
  ]
  return (
    [
      header,
      ...rows.map((r) => [
        r.period,
        r.timestamp || null,
        r.scope,
        granularity,
        r.actual,
        r.forecast,
        r.variance,
        r.quality,
        r.source,
        r.publication,
        false,
        r.stale,
        r.periodConvention,
        r.retrievedAt,
      ]),
    ]
      .map((row) => row.map(cell).join(','))
      .join('\r\n') + '\r\n'
  )
}
export type { ReportSource }
