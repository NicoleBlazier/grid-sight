import { formatSigned } from './displayFormat'
import type { WeatherZone } from '../../components/interactive/weatherZones'
import { WEATHER_ZONES } from '../../components/interactive/weatherZones'
import type { LiveReading } from './types'
export function selectedDemand(
  row: LiveReading,
  zones: readonly WeatherZone[],
  side: 'actual' | 'forecast',
): number | null {
  const unique = [...new Set(zones)]
  if (!unique.length) return null
  if (WEATHER_ZONES.every((z) => unique.includes(z.value))) return row[side]
  const values = unique.map((z) => row.zones[z][side])
  return values.every((v): v is number => v !== null) ? values.reduce((sum, v) => sum + v, 0) : null
}
export function variance(actual: number | null, forecast: number | null) {
  if (actual === null || forecast === null) return { mw: null, pct: null }
  return {
    mw: actual - forecast,
    pct: forecast === 0 ? null : ((actual - forecast) / forecast) * 100,
  }
}

export const allZones = WEATHER_ZONES.map((zone) => zone.value)
export const formatMW = (value: number) =>
  `${value.toLocaleString('en-US', { maximumFractionDigits: 0 })} MW`
export const signed = formatSigned
export const percent = (actual: number, forecast: number) =>
  forecast === 0 ? null : ((actual - forecast) / forecast) * 100
