import type { DemandSeries } from './chartTypes'
interface Props {
  visible: Record<DemandSeries, boolean>
  onToggle: (series: DemandSeries) => void
}
export function ChartLegend({ visible, onToggle }: Props) {
  return (
    <div className="gs-chart-legend" role="group" aria-label="Chart series">
      {(['actual', 'forecast'] as const).map((series) => (
        <button
          key={series}
          type="button"
          aria-pressed={visible[series]}
          onClick={() => onToggle(series)}
        >
          <span aria-hidden="true" className={`gs-chart-swatch gs-chart-swatch--${series}`} />
          {series === 'actual' ? 'Actual' : 'Forecast'}
        </button>
      ))}
    </div>
  )
}
