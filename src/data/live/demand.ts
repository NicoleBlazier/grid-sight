import { eiaPeriods, centralTimestamp, centralDayHours } from './timeCoverage'
import type { DemandPoint } from '../../components/charts/chartTypes'
import type { DemandReading, DemandWindow, Granularity } from './types'
import { variance } from './metrics'
import type { EiaDay } from './types'

export function eiaPoints(day: EiaDay | undefined): DemandPoint[] {
  if (!day?.readings.length) return []
  const byPeriod = new Map(day.readings.map((row) => [row.period, row.averageMW]))
  return eiaPeriods(day.date).map((period) => {
    const stamp = centralTimestamp(period)
    const label = stamp.slice(0, 10) === day.date ? stamp.slice(11, 16) : '24:00'
    return {
      id: period,
      label: `${label} (${stamp.slice(-6)})`,
      actual: byPeriod.get(period) ?? null,
      forecast: null,
    }
  })
}

export function liveDemandRows(
  points: readonly DemandPoint[],
  date: string,
  granularity: Granularity,
  window: DemandWindow,
  normalDay: boolean,
): DemandReading[] {
  const input = points.map((point) => ({
    ...point,
    actual: window === 'forecast' ? null : point.actual,
    forecast: window.startsWith('history') ? null : point.forecast,
  }))
  if (!input.length) return []
  const average = (key: 'actual' | 'forecast') =>
    normalDay &&
    input.length === centralDayHours(date) &&
    input.every((point) => point[key] !== null)
      ? input.reduce((sum, point) => sum + (point[key] ?? 0), 0) / input.length
      : null
  const selected =
    granularity === 'daily'
      ? [
          {
            id: `${date}-daily`,
            label: date,
            actual: average('actual'),
            forecast: average('forecast'),
          },
        ]
      : input
  return selected.map((point, order) => ({
    ...point,
    order,
    variance: variance(point.actual, point.forecast).pct,
    quality:
      window === 'forecast'
        ? point.forecast === null
          ? 'Unavailable'
          : 'Complete'
        : point.actual === null
          ? point.forecast === null
            ? 'Unavailable'
            : 'Partial'
          : window.startsWith('history') || point.forecast !== null
            ? 'Complete'
            : 'Partial',
  }))
}
