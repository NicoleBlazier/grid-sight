import type { DemandPoint } from './chartTypes'
import { formatReading, getVariance } from './chartUtils'
export function ReadingsTable({ points, unit }: { points: readonly DemandPoint[]; unit: string }) {
  return (
    <details className="gs-chart-readings">
      <summary>View readings as a table</summary>
      <div className="gs-chart-table-scroll" tabIndex={0} role="region" aria-label="Chart readings">
        <table>
          <caption>Interval readings ({unit})</caption>
          <thead>
            <tr>
              <th scope="col">Interval</th>
              <th scope="col">Actual</th>
              <th scope="col">Forecast</th>
              <th scope="col">Variance</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.id}>
                <th scope="row">{p.label}</th>
                <td>{formatReading(p.actual, unit)}</td>
                <td>{formatReading(p.forecast, unit)}</td>
                <td>{formatReading(getVariance(p), unit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
