import { readPreferences, preferredDate } from '../data/workspacePreferences'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert, Button, Card, MetricCard, DataSource, EmptyState } from '../components/ui'
import { WeatherZoneSelect, type WeatherZone } from '../components/interactive'
import { DemandChart, WeatherZoneBar } from '../components/charts'
import { WEATHER_ZONES } from '../components/interactive/weatherZones'
import { formatMW, percent, signed } from '../data/live/metrics'
import { centralToday, previousDay, liveOverview } from '../data/live/overview'
import { isDemandDate } from '../data/live/apiClient'
import { useErcotDay } from '../hooks/useDemandQueries'
import '../styles/overview.css'

const allZones = WEATHER_ZONES.map((zone) => zone.value)
const initialDate = () => preferredDate(centralToday(), previousDay(centralToday()))

export function ExecutiveOverview() {
  const [date, setDate] = useState(initialDate)
  const [selected, setSelected] = useState<WeatherZone[]>(() => readPreferences().zones)
  const reset = () => {
    setDate(initialDate())
    setSelected(readPreferences().zones)
  }
  const valid = isDemandDate(date) && date <= centralToday()
  const request = useErcotDay(date, valid)
  const day = valid ? request.data : undefined
  const { points, latest, peak, zones, deviations } = liveOverview(day, selected)
  const actual = latest?.actual ?? null
  const forecast = latest?.forecast ?? null
  const variance = actual !== null && forecast !== null ? percent(actual, forecast) : null
  const delta = actual !== null && forecast !== null ? actual - forecast : null
  const stale = !!day && request.isError
  const metricState = (value: number | null) =>
    !valid
      ? 'unavailable'
      : request.isPending
        ? 'loading'
        : request.isError && !day
          ? 'error'
          : value === null
            ? 'unavailable'
            : stale
              ? 'stale'
              : 'ready'
  const query = new URLSearchParams({ start: date, end: date, zone: selected.join(',') }).toString()
  const scope = selected.length === allZones.length ? 'ERCOT system' : 'Selected weather zones'
  const updated =
    day && (day.actualRetrievedAt || day.forecastRetrievedAt)
      ? new Intl.DateTimeFormat('en-US', {
          timeZone: 'America/Chicago',
          dateStyle: 'medium',
          timeStyle: 'long',
        }).format(new Date(day.actualRetrievedAt || day.forecastRetrievedAt))
      : undefined
  return (
    <div className="overview-page" aria-busy={valid && request.isFetching}>
      <div className="overview-filters">
        <div className="gs-field">
          <label htmlFor="overview-date">Reporting date (CT)</label>
          <input
            id="overview-date"
            type="date"
            min="2000-01-02"
            max={centralToday()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <WeatherZoneSelect value={selected} onChange={setSelected} />
        <Button variant="text" onClick={reset}>
          Reset filters
        </Button>
        <DataSource
          source="ERCOT hourly actuals and forecast"
          updated={updated}
          publication={day?.forecastPublication ? day.forecastPublication : undefined}
          stale={stale}
        />
      </div>
      <div className="cluster">
        <Button
          variant="secondary"
          loading={valid && request.isFetching}
          disabled={!valid}
          onClick={() => {
            void request.refetch()
          }}
        >
          Refresh data
        </Button>
        <p className="overview-note" role="status">
          {valid && request.isFetching
            ? 'Retrieving ERCOT readings…'
            : day
              ? 'Live API source · reported hourly readings'
              : 'ERCOT data service'}
        </p>
      </div>
      <p className="overview-note">
        {scope} · One operating day · Hour ending 24:00 denotes midnight at the end of the operating
        day.
      </p>
      {!valid && <Alert tone="error" title="Choose a valid reporting date" />}
      {valid && request.isError && (
        <Alert
          tone="error"
          title={
            stale
              ? 'Refresh failed — showing previously retrieved data'
              : 'Unable to retrieve ERCOT data'
          }
          action={
            <Button
              variant="secondary"
              onClick={() => {
                void request.refetch()
              }}
            >
              Retry
            </Button>
          }
        >
          {request.error instanceof Error ? request.error.message : 'Please try again.'}
        </Alert>
      )}
      {day?.warnings.map((warning) => (
        <Alert key={warning} title="Data coverage notice">
          {warning}
        </Alert>
      ))}
      <div className="kpi-grid" aria-label="Demand summary">
        <MetricCard
          label="Latest reported demand"
          value={actual === null ? '—' : formatMW(actual)}
          state={metricState(actual)}
          detail={`Hour ending ${latest?.label ?? '—'} CT`}
        />
        <MetricCard
          label="Forecast demand"
          value={forecast === null ? '—' : formatMW(forecast)}
          state={metricState(forecast)}
          detail={`Same delivery hour ${latest?.label ?? '—'} CT`}
        />
        <MetricCard
          label="Peak reported demand"
          value={peak?.actual == null ? '—' : formatMW(peak.actual)}
          state={metricState(peak?.actual ?? null)}
          detail={`Hourly maximum · ${peak?.label ?? '—'} CT`}
        />
        <MetricCard
          label="Forecast variance"
          value={variance === null ? '—' : `${signed(variance)}%`}
          state={metricState(variance)}
          detail={delta === null ? undefined : `${signed(delta, 0)} MW · Same delivery hour`}
        />
      </div>
      {day &&
        (!points.length ? (
          <Card>
            <EmptyState
              title="No readings available"
              description="Choose another reporting date or weather zone."
              action={<Button onClick={reset}>Reset filters</Button>}
            />
          </Card>
        ) : (
          <>
            <Card description={`${date} · ${scope} · Hour ending CT · MW`}>
              <DemandChart points={points} title="Electricity demand" />
            </Card>
            <div className="overview-lower">
              <Card
                heading="Demand by weather zone"
                description={`Hourly readings · ${latest?.label ?? '—'} CT · MW`}
                action={
                  <Link className="overview-link" to={`/regional?${query}`}>
                    View weather zones →
                  </Link>
                }
              >
                <WeatherZoneBar zones={zones} />
              </Card>
              <Card
                heading="Notable deviations"
                description="Largest absolute percentage deviations · selected zones"
              >
                {deviations.length ? (
                  <ul className="overview-deviations">
                    {deviations.map((row) => (
                      <li key={row.id}>
                        <strong>
                          {row.label} · {row.hour} CT
                        </strong>
                        <p>
                          {signed(row.pct)}% variance · {signed(row.delta, 0)} MW
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="overview-note">No comparable readings.</p>
                )}
                <Link className="overview-link" to={`/demand?${query}`}>
                  Investigate demand →
                </Link>
              </Card>
            </div>
          </>
        ))}
      <footer className="overview-note">
        ERCOT · Prior-day forecast comparison ·{' '}
        {day?.forecastModel ? `Model ${day.forecastModel} · ` : ''}Not for operational use.
      </footer>
    </div>
  )
}
