import type { DemandPoint, DemandSeries } from './chartTypes'
import { formatReading, getVariance } from './chartUtils'
interface Props {
  point: DemandPoint
  unit: string
  visible?: Record<DemandSeries, boolean>
  varianceOnly?: boolean
}
export function ChartTooltip({ point, unit, visible, varianceOnly }: Props) {
  return (
    <div className="gs-chart-tooltip">
      <strong>{point.label}</strong>
      {varianceOnly ? (
        <div>Variance: {formatReading(getVariance(point), unit)}</div>
      ) : (
        <>
          {visible?.actual !== false && <div>Actual: {formatReading(point.actual, unit)}</div>}
          {visible?.forecast !== false && (
            <div>Forecast: {formatReading(point.forecast, unit)}</div>
          )}
        </>
      )}
    </div>
  )
}
