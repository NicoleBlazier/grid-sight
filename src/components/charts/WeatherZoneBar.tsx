import { formatSigned } from '../../data/live/displayFormat'
import type { ZoneReading } from './chartTypes'
import { formatReading } from './chartUtils'
export function WeatherZoneBar({
  zones,
  unit = 'MW',
  onSelect,
}: {
  zones: readonly ZoneReading[]
  unit?: string
  onSelect?: (zone: ZoneReading) => void
}) {
  const valid = (v: number | null): v is number => v !== null && Number.isFinite(v)
  const max = Math.max(
    1,
    ...zones.flatMap((z) => [z.actual, z.forecast].filter(valid).map((v) => Math.max(0, v))),
  )
  const position = (v: number) => `${(Math.max(0, v) / max) * 100}%`
  return (
    <section className="gs-chart" aria-label="Weather zone comparison">
      {!zones.length ? (
        <p role="status">No regional readings available.</p>
      ) : (
        <>
          <div className="gs-zone-key">
            <span>
              <i className="gs-zone-key-actual" /> Actual ({unit})
            </span>
            <span>
              <i className="gs-zone-key-forecast" /> Forecast marker
            </span>
          </div>
          <div className="gs-zone-head" aria-hidden="true">
            <span>Weather zone</span>
            <span />
            <div className="gs-zone-numbers">
              <span>Actual</span>
              <span>Variance</span>
            </div>
          </div>
          <ul className="gs-zone-compact">
            {zones.map((z) => {
              const variance =
                valid(z.actual) && valid(z.forecast) && z.forecast !== 0
                  ? ((z.actual - z.forecast) / z.forecast) * 100
                  : null
              return (
                <li key={z.id}>
                  <div className="gs-zone-label">
                    {onSelect ? (
                      <button type="button" onClick={() => onSelect(z)}>
                        {z.label} — view details
                      </button>
                    ) : (
                      <strong>{z.label}</strong>
                    )}
                  </div>
                  <div className="gs-zone-track gs-zone-track--compact" aria-hidden="true">
                    {valid(z.actual) && z.actual >= 0 && (
                      <div className="gs-zone-fill" style={{ width: position(z.actual) }} />
                    )}
                    {valid(z.forecast) && z.forecast >= 0 && (
                      <i className="gs-zone-marker" style={{ left: position(z.forecast) }} />
                    )}
                  </div>
                  <div className="gs-zone-numbers">
                    <span>{formatReading(z.actual, unit)}</span>
                    <span>{variance === null ? '—' : `${formatSigned(variance)}%`}</span>
                  </div>
                  <details className="gs-zone-exact">
                    <summary>
                      Forecast details<span className="sr-only"> for {z.label}</span>
                    </summary>
                    <span>Forecast: {formatReading(z.forecast, unit)}</span>
                  </details>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}
