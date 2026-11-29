import { readPreferences, preferredDate } from '../data/workspacePreferences'
import { Search } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Alert, Button, Card, MetricCard, DataSource, EmptyState } from '../components/ui'
import {
  WeatherZoneSelect,
  Pagination,
  Drawer,
  type WeatherZone,
  type TableColumn,
  type TableSort,
} from '../components/interactive'
import { DataTable } from '../components/interactive/DataTable'
import { sortRows } from '../components/interactive/tableUtils'
import { DemandChart } from '../components/charts'
import { allZones, formatMW, percent, signed } from '../data/live/metrics'
import { centralToday, previousDay, liveOverview } from '../data/live/overview'
import { isDemandDate } from '../data/live/apiClient'
import { useErcotDay } from '../hooks/useDemandQueries'
import type { ErcotDay } from '../data/live/types'
import { liveRegional, type RegionalRow } from '../data/live/regional'
import '../styles/regional.css'

const initialDate = () => preferredDate(centralToday(), previousDay(centralToday()))
const mw = (value: number | null) => (value === null ? '—' : formatMW(value))
const initialSort: TableSort = { key: 'label', direction: 'asc' }
const columns: TableColumn<RegionalRow>[] = [
  { key: 'label', label: 'Weather zone', render: (r) => r.label, sortValue: (r) => r.label },
  {
    key: 'actual',
    label: 'Actual (MW)',
    numeric: true,
    render: (r) => mw(r.actual),
    sortValue: (r) => r.actual,
  },
  {
    key: 'share',
    label: 'System share (%)',
    numeric: true,
    render: (r) => (r.share === null ? '—' : `${r.share.toFixed(1)}%`),
    sortValue: (r) => r.share,
  },
  {
    key: 'forecast',
    label: 'Forecast (MW)',
    numeric: true,
    render: (r) => mw(r.forecast),
    sortValue: (r) => r.forecast,
  },
  {
    key: 'variance',
    label: 'Variance (%)',
    numeric: true,
    render: (r) => (r.variance === null ? '—' : `${signed(r.variance)}%`),
    sortValue: (r) => r.variance,
  },
  {
    key: 'hour',
    label: 'Hour ending (CT)',
    render: (r) => `${r.hourLabel} CT`,
    sortValue: (r) => r.hour,
  },
]
function ZoneDetail({ row, day }: { row: RegionalRow; day: ErcotDay }) {
  const { points, peak } = liveOverview(day, [row.id])
  const delta = row.actual !== null && row.forecast !== null ? row.actual - row.forecast : null
  return (
    <div className="regional-detail">
      <p className="regional-note">
        ERCOT · {row.date} · Hour ending {row.hourLabel} CT
      </p>
      <div className="regional-detail-grid">
        <MetricCard
          label="Actual demand"
          value={mw(row.actual)}
          state={row.actual === null ? 'unavailable' : 'ready'}
        />
        <MetricCard
          label="Forecast demand"
          value={mw(row.forecast)}
          state={row.forecast === null ? 'unavailable' : 'ready'}
        />
        <MetricCard
          label="Peak demand"
          value={mw(peak?.actual ?? null)}
          detail={`${peak?.label ?? '—'} CT`}
        />
        <MetricCard
          label="Demand variance"
          value={row.variance === null ? '—' : `${signed(row.variance)}%`}
          detail={delta === null ? undefined : `${signed(delta, 0)} MW`}
        />
      </div>
      <DemandChart points={points} title="Hourly demand trend" />
      <DataSource
        source={`ERCOT · ${row.label} weather zone`}
        updated={day.actualRetrievedAt || day.forecastRetrievedAt || undefined}
        publication={day.forecastPublication ?? undefined}
        delivery={`${row.date} ${row.hourLabel} CT`}
      />
    </div>
  )
}
export function RegionalPerformance() {
  const [params] = useSearchParams()
  const [date, setDate] = useState(() => {
    const start = params.get('start')
    return start && isDemandDate(start) && start <= centralToday() ? start : initialDate()
  })
  const [zones, setZones] = useState<WeatherZone[]>(() => {
    const requested = params.get('zone')?.split(',')
    const valid = allZones.filter((z) => requested?.includes(z))
    return valid.length ? valid : readPreferences().zones
  })
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<TableSort>(initialSort)
  const [detail, setDetail] = useState<WeatherZone | null>(null)
  const valid = isDemandDate(date) && date <= centralToday()
  const request = useErcotDay(date, valid)
  const day = valid ? request.data : undefined
  const { rows, latest } = liveRegional(day, zones)
  const detailRow = rows.find((row) => row.id === detail)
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
  const updated =
    day && (day.actualRetrievedAt || day.forecastRetrievedAt)
      ? new Intl.DateTimeFormat('en-US', {
          timeZone: 'America/Chicago',
          dateStyle: 'medium',
          timeStyle: 'long',
        }).format(new Date(day.actualRetrievedAt || day.forecastRetrievedAt))
      : undefined
  const visible = sortRows(
    rows.filter((r) => r.label.toLowerCase().includes(search.trim().toLowerCase())),
    columns,
    sort,
  )
  const actual = latest?.actual ?? null,
    forecast = latest?.forecast ?? null
  const variance = actual !== null && forecast !== null ? percent(actual, forecast) : null
  function reset() {
    setDate(initialDate())
    setDetail(null)
    setZones(readPreferences().zones)
    setSearch('')
    setSort(initialSort)
  }
  return (
    <div className="regional-page" aria-busy={valid && request.isFetching}>
      <div className="regional-filters">
        <div className="gs-field">
          <label htmlFor="regional-date">Reporting date (CT)</label>
          <input
            id="regional-date"
            type="date"
            min="2000-01-02"
            max={centralToday()}
            value={date}
            onChange={(e) => {
              setDate(e.target.value)
              setDetail(null)
            }}
          />
        </div>
        <WeatherZoneSelect
          value={zones}
          onChange={(v) => {
            setZones(v)
            setDetail(null)
          }}
        />
        <Button variant="text" onClick={reset}>
          Reset filters
        </Button>
        <DataSource
          source="ERCOT hourly actuals and forecast"
          updated={updated}
          publication={day?.forecastPublication ?? undefined}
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
        <p className="regional-note" role="status">
          {valid && request.isFetching
            ? 'Retrieving ERCOT readings…'
            : stale
              ? 'Previously retrieved data'
              : day
                ? 'Live API source · reported hourly readings'
                : 'ERCOT data service'}
        </p>
      </div>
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
              onClick={() => {
                void request.refetch()
              }}
            >
              Retry
            </Button>
          }
        >
          {request.error.message}
        </Alert>
      )}
      {day?.warnings.map((w) => (
        <Alert key={w} title="Data coverage notice">
          {w}
        </Alert>
      ))}
      <div className="kpi-grid">
        <MetricCard label="Weather zones" value={String(zones.length)} />
        <MetricCard
          label="Latest reported demand"
          value={actual === null ? '—' : formatMW(actual)}
          state={metricState(actual)}
        />
        <MetricCard
          label="Forecast total demand"
          value={forecast === null ? '—' : formatMW(forecast)}
          state={metricState(forecast)}
        />
        <MetricCard
          label="Total variance"
          value={variance === null ? '—' : `${signed(variance)}%`}
          state={metricState(variance)}
        />
      </div>
      <p className="regional-note">
        {date} · Hour ending {latest?.label ?? '—'} CT ·{' '}
        {zones.length === 8 ? 'ERCOT system' : 'Selected zones'} · Hourly reported actuals, not
        instantaneous demand.
      </p>
      <Card heading="Weather zones" description="Select a weather zone to view details">
        <div className="regional-search">
          <label className="sr-only" htmlFor="regional-search">
            Search weather zones
          </label>
          <div className="regional-search-input">
            <Search size={18} aria-hidden="true" />
            <input
              id="regional-search"
              type="search"
              placeholder="Search weather zones"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <span className="regional-note" role="status">
            {visible.length} {visible.length === 1 ? 'result' : 'results'}
          </span>
        </div>
        {!rows.length && !request.isPending && !request.isError ? (
          <EmptyState
            title="No readings available"
            description="Choose another reporting date or weather zone."
            action={<Button onClick={reset}>Reset filters</Button>}
          />
        ) : (
          <>
            <DataTable
              rows={visible}
              columns={columns}
              rowKey={(r) => r.id}
              caption="Weather zone demand · ERCOT"
              loading={valid && request.isPending}
              errorMessage={request.isError && !day ? request.error.message : undefined}
              onRetry={() => {
                void request.refetch()
              }}
              sort={sort}
              onSortChange={setSort}
              onRowSelect={(r) => setDetail(r.id)}
              rowActionLabel={(r) => `View ${r.label} details`}
            />
            <Pagination page={1} pageSize={8} total={visible.length} onChange={() => {}} />
          </>
        )}
        <aside className="regional-method">
          <h3>Compare like for like</h3>
          <p>
            Actual and forecast refer to the same delivery hour. Share = zone actual ÷ ERCOT system
            actual × 100. Filtered shares may total less than 100%; rounding may affect totals.
          </p>
          <p>
            Variance = (actual − forecast) ÷ forecast × 100. Positive values mean demand is above
            forecast.
          </p>
        </aside>
      </Card>
      <footer className="regional-note">
        Source: ERCOT · Prior-day forecast comparison · Not for operational use.
      </footer>
      <Drawer
        open={!!detailRow && !!day}
        title={detailRow ? `${detailRow.label} weather zone` : 'Weather zone'}
        onClose={() => setDetail(null)}
      >
        {detailRow && day && <ZoneDetail row={detailRow} day={day} />}
      </Drawer>
    </div>
  )
}
