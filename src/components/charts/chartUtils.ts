import type { DemandPoint } from './chartTypes'
export const formatReading = (value: number | null, unit: string) =>
  value == null || !Number.isFinite(value)
    ? 'Unavailable'
    : `${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${unit}`
export const getVariance = (point: DemandPoint): number | null =>
  point.actual == null || point.forecast == null ? null : point.actual - point.forecast

/** Padded, rounded scale covering both series, independent of legend visibility. */
export function demandDomain(points: readonly DemandPoint[]): [number, number] {
  const values = points
    .flatMap((p) => [p.actual, p.forecast])
    .filter((v): v is number => v !== null && Number.isFinite(v))
  if (!values.length) return [0, 1]
  const min = Math.min(...values),
    max = Math.max(...values)
  const pad = Math.max((max - min) * 0.12, Math.abs(max) * 0.02, 1)
  const raw = (max - min + 2 * pad) / 4
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  const step = ([1, 2, 5, 10].find((v) => v * magnitude >= raw) ?? 10) * magnitude
  return [
    min >= 0
      ? Math.max(0, Math.floor((min - pad) / step) * step)
      : Math.floor((min - pad) / step) * step,
    Math.ceil((max + pad) / step) * step,
  ]
}
export const axisNumber = (value: number) =>
  value.toLocaleString('en-US', { maximumFractionDigits: 2 })
