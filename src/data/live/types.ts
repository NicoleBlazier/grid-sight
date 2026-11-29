import type { DemandPoint } from '../../components/charts/chartTypes'
import type { WeatherZone } from '../../components/interactive/weatherZones'
export type DemandValues = Record<WeatherZone, number | null>
export interface LiveReading {
  id: string
  date: string
  hour: number
  dstFlag: boolean
  actual: number | null
  forecast: number | null
  zones: Record<WeatherZone, { actual: number | null; forecast: number | null }>
}
export interface ErcotDay {
  source: 'ERCOT'
  date: string
  readings: LiveReading[]
  forecastPublication: string | null
  forecastModel: string | null
  actualRetrievedAt: string
  forecastRetrievedAt: string
  warnings: string[]
}
export interface EiaDay {
  source: 'EIA'
  date: string
  retrievedAt: string
  periodConvention: 'utc-hour-ending'
  readings: { period: string; energyMWh: number | null; averageMW: number | null }[]
}

export type Granularity = 'hourly' | 'daily'
export type DemandWindow = 'comparison' | 'forecast' | 'history-ercot' | 'history-eia'
export interface DemandReading extends DemandPoint {
  order: number
  variance: number | null
  quality: string
}

export type ReportSource = 'ercot' | 'eia'
export interface ReportRow {
  id: string
  period: string
  timestamp: string
  scope: string
  actual: number | null
  forecast: number | null
  variance: number | null
  quality: string
  order: number
}
