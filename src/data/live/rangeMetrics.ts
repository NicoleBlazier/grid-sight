import { centralDayHours, expectedErcotKeys } from './timeCoverage'
import type { WeatherZone } from '../../components/interactive/weatherZones'
import type { Granularity, DemandWindow } from './types'
import type { ErcotDay, EiaDay } from './types'
import { liveOverview } from './overview'
import { eiaPoints, liveDemandRows } from './demand'
import { liveReportRows } from './reports'

type Day = ErcotDay | EiaDay
export function normalCoverage(day: Day): boolean {
  if (day.source === 'EIA') return day.readings.length === centralDayHours(day.date)
  const keys = new Set(day.readings.map((r) => `${r.hour}-${r.dstFlag ? 1 : 0}`))
  const expected = expectedErcotKeys(day.date)
  return keys.size === expected.length && expected.every((k) => keys.has(k))
}
export function rangeDemandRows(
  days: readonly Day[],
  zones: readonly WeatherZone[],
  granularity: Granularity,
  window: DemandWindow,
) {
  return days
    .flatMap((day) => {
      const points = day.source === 'EIA' ? eiaPoints(day) : liveOverview(day, zones).points
      return liveDemandRows(points, day.date, granularity, window, normalCoverage(day)).map(
        (row) => ({
          ...row,
          label:
            granularity === 'hourly' && days.length > 1 ? `${day.date} ${row.label}` : row.label,
        }),
      )
    })
    .map((row, order) => ({ ...row, order }))
}
export function rangeReportRows(
  days: readonly Day[],
  zones: readonly WeatherZone[],
  granularity: Granularity,
  stale: boolean,
) {
  return days
    .flatMap((day) => liveReportRows(day, zones, granularity, stale))
    .map((row, order) => ({ ...row, order }))
}
