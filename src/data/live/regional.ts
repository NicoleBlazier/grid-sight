import { WEATHER_ZONES, type WeatherZone } from '../../components/interactive/weatherZones'
import { liveOverview, readingLabel } from './overview'
import type { ErcotDay } from './types'

export function liveRegional(day: ErcotDay | undefined, selected: readonly WeatherZone[]) {
  const overview = liveOverview(day, selected)
  const reading = day?.readings.find((row) => row.id === overview.latest?.id)
  const rows = reading
    ? WEATHER_ZONES.filter((zone) => selected.includes(zone.value)).map((zone) => {
        const { actual, forecast } = reading.zones[zone.value]
        return {
          id: zone.value,
          label: zone.label,
          actual,
          forecast,
          share:
            actual !== null && reading.actual !== null && reading.actual > 0
              ? (actual / reading.actual) * 100
              : null,
          variance:
            actual !== null && forecast !== null && forecast !== 0
              ? ((actual - forecast) / forecast) * 100
              : null,
          date: reading.date,
          hour: reading.hour,
          hourLabel: readingLabel(reading),
        }
      })
    : []
  return { ...overview, rows }
}
export type RegionalRow = ReturnType<typeof liveRegional>['rows'][number]
