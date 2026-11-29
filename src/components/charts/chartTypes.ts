export interface DemandPoint {
  /** Unique interval identifier, including offset for repeated DST hours. */
  id: string
  label: string
  actual: number | null
  forecast: number | null
}
export interface ZoneReading {
  id: string
  label: string
  actual: number | null
  forecast: number | null
}
export type DemandSeries = 'actual' | 'forecast'
