import { readPreferences, preferredDate } from '../data/workspacePreferences'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Alert, Button, Card, MetricCard, Badge, EmptyState, DataSource } from '../components/ui'
import {
  WeatherZoneSelect,
  Select,
  DateRangePicker,
  DataTable,
  Pagination,
  type WeatherZone,
  type TableColumn,
  type TableSort,
} from '../components/interactive'
import { sortRows } from '../components/interactive/tableUtils'
import { DemandChart } from '../components/charts'
import type { DemandPoint } from '../components/charts/chartTypes'
import { allZones, formatMW, signed } from '../data/live/metrics'
import { centralToday, previousDay } from '../data/live/overview'
import { isDemandDate } from '../data/live/apiClient'
import { rangeDates, rangeLabel, forecastMaxDate } from '../data/live/dateRange'
import { normalCoverage, rangeDemandRows } from '../data/live/rangeMetrics'
import { useDemandRange } from '../hooks/useDemandRange'
import { type DemandReading, type DemandWindow, type Granularity } from '../data/live/types'
import '../styles/demand.css'

const PAGE_SIZE = 12
const defaultSort: TableSort = { key: 'hour', direction: 'desc' }
const columns: TableColumn<DemandReading>[] = [
  { key: 'hour', label: 'Period', render: (r) => r.label, sortValue: (r) => r.order },
  {
    key: 'actual',
    label: 'Actual demand (MW)',
    numeric: true,
    render: (r) => (r.actual === null ? '—' : formatMW(r.actual)),
    sortValue: (r) => r.actual,
  },
  {
    key: 'forecast',
    label: 'Forecast (MW)',
    numeric: true,
    render: (r) => (r.forecast === null ? '—' : formatMW(r.forecast)),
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
    key: 'quality',
    label: 'Data quality',
    render: (r) => (
      <Badge tone={r.quality.startsWith('Complete') ? 'success' : 'neutral'}>{r.quality}</Badge>
    ),
  },
]
const windows = [
  { value: 'comparison', label: 'Actual vs forecast' },
  { value: 'forecast', label: 'Forecast only · selected range' },
  { value: 'history-ercot', label: 'Historical · ERCOT' },
  { value: 'history-eia', label: 'Historical · EIA (system only)' },
]

function PercentageVariance({ rows }: { rows: DemandReading[] }) {
  const [index, setIndex] = useState(0)
  const [pinned, setPinned] = useState(false)
  const [focused, setFocused] = useState(false)
  const current = Math.min(index, Math.max(0, rows.length - 1))
  const row = rows[current]
  return (
    <section className="gs-chart" aria-label="Demand variance">
      <h3>Demand variance</h3>
      <p className="gs-chart-hint">Above / below forecast · %</p>
      {!rows.some((r) => r.variance !== null) ? (
        <p role="status">No comparable readings available.</p>
      ) : (
        <>
          <div className="demand-variance-plot" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={rows}
                accessibilityLayer={false}
                margin={{ top: 12, right: 12, left: 0, bottom: 8 }}
              >
                <CartesianGrid vertical={false} stroke="var(--color-chart-grid)" />
                <XAxis
                  dataKey="id"
                  tickFormatter={(id) => rows.find((r) => r.id === id)?.label ?? String(id)}
                  minTickGap={24}
                  tick={{ fontSize: 12 }}
                />
                <YAxis
                  width={65}
                  tickFormatter={(v) => `${Number(v.toFixed(2))}%`}
                  tick={{ fontSize: 12 }}
                />
                <ReferenceLine y={0} stroke="var(--color-text-muted)" strokeWidth={1.5} />
                <Tooltip
                  cursor={{ fill: 'var(--color-accent-surface)', opacity: 0.6 }}
                  content={({ label }) => {
                    const point = rows.find((r) => r.id === label)
                    return point ? (
                      <div className="gs-chart-tooltip">
                        {point.label} ·{' '}
                        {point.variance === null ? 'Unavailable' : `${signed(point.variance)}%`}
                      </div>
                    ) : null
                  }}
                />
                <Bar dataKey="variance" fill="var(--color-chart-actual)" isAnimationActive={false}>
                  {rows.map((r) => (
                    <Cell
                      key={r.id}
                      fill={
                        r.variance !== null && r.variance < 0
                          ? 'var(--color-chart-forecast)'
                          : 'var(--color-chart-actual)'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="gs-chart-inspector">
            <button
              type="button"
              aria-pressed={pinned}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onClick={() => setPinned((v) => !v)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setPinned(false)
                  setFocused(false)
                } else if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
                  e.preventDefault()
                  setFocused(true)
                  setIndex(
                    e.key === 'Home'
                      ? 0
                      : e.key === 'End'
                        ? rows.length - 1
                        : Math.max(
                            0,
                            Math.min(rows.length - 1, current + (e.key === 'ArrowRight' ? 1 : -1)),
                          ),
                  )
                }
              }}
            >
              Inspect variance · {current + 1} of {rows.length}
            </button>
            <span className="gs-chart-hint">
              Arrow keys to browse, Enter to pin, Escape to dismiss.
            </span>
            {(focused || pinned) && row && (
              <p aria-live="polite">
                {row.label}: {row.variance === null ? 'Unavailable' : `${signed(row.variance)}%`}
              </p>
            )}
          </div>
        </>
      )}
    </section>
  )
}

export function DemandAnalytics() {
  const [params] = useSearchParams()
  const [range, setRange] = useState(() => {
    const start = params.get('start')
    const date =
      start && isDemandDate(start)
        ? start
        : preferredDate(centralToday(), previousDay(centralToday()))
    const end = params.get('end') ?? date
    return rangeDates({ start: date, end }).length
      ? { start: date, end }
      : { start: date, end: date }
  })
  const date = rangeLabel(range)
  const [zones, setZones] = useState<WeatherZone[]>(() => {
    const requested = params.get('zone')?.split(',')
    const valid = allZones.filter((z) => requested?.includes(z))
    return valid.length ? valid : readPreferences().zones
  })
  const [granularity, setGranularity] = useState<Granularity>(() => readPreferences().granularity)
  const [window, setWindow] = useState<DemandWindow>('comparison')
  const [sort, setSort] = useState<TableSort>(defaultSort)
  const [page, setPage] = useState(1)
  const reset = () => {
    setRange({
      start: preferredDate(centralToday(), previousDay(centralToday())),
      end: preferredDate(centralToday(), previousDay(centralToday())),
    })
    setZones(readPreferences().zones)
    setGranularity(readPreferences().granularity)
    setWindow('comparison')
    setSort(defaultSort)
    setPage(1)
  }
  const eia = window === 'history-eia'
  const maxDate = window === 'forecast' ? forecastMaxDate() : centralToday()
  const valid = rangeDates(range, maxDate).length > 0
  const request = useDemandRange(eia ? 'EIA' : 'ERCOT', range, maxDate)
  const days = valid ? (request.data?.days ?? []) : []
  const failedDates = valid ? (request.data?.failedDates ?? []) : []
  const day = days[days.length - 1]
  const scope =
    eia || zones.length === allZones.length ? 'ERCOT system' : `${zones.length} selected zones`
  const normalDay = days.every(normalCoverage)
  const rows = rangeDemandRows(days, zones, granularity, window)
  const chartPoints = failedDates.length
    ? rangeDates(range, maxDate).flatMap<DemandPoint>((d) => {
        if (failedDates.includes(d))
          return [
            { id: `${d}-unavailable`, label: `${d} · unavailable`, actual: null, forecast: null },
          ]
        return rows
          .filter((r) => r.id.startsWith(d))
          .map((r) => ({
            ...r,
            label: granularity === 'hourly' && !r.label.startsWith(d) ? `${d} ${r.label}` : r.label,
          }))
      })
    : rows
  const hourly = rangeDemandRows(days, zones, 'hourly', window)
  const peak = hourly.reduce<DemandReading | undefined>(
    (best, r) => (r.actual !== null && (!best || r.actual > (best.actual ?? -Infinity)) ? r : best),
    undefined,
  )
  const sorted = sortRows(rows, columns, sort)
  const currentPage = Math.min(page, Math.max(1, Math.ceil(rows.length / PAGE_SIZE)))
  const latest = [...rows].reverse().find((r) => r.actual !== null || r.forecast !== null)
  const stale = valid && !!request.data && request.isError
  return (
    <div className="demand-page" aria-busy={valid && request.isFetching}>
      <div className="demand-filters">
        <DateRangePicker
          value={range}
          min="2000-01-02"
          max={maxDate}
          onChange={(v) => {
            setRange(v)
            setPage(1)
          }}
        />
        <WeatherZoneSelect
          value={zones}
          systemOnly={eia}
          onChange={(v) => {
            setZones(v)
            setPage(1)
          }}
        />
        <Select
          label="Granularity"
          value={granularity}
          options={[
            { value: 'hourly', label: 'Hourly' },
            { value: 'daily', label: 'Daily average' },
          ]}
          onChange={(e) => {
            setGranularity(e.target.value as Granularity)
            setPage(1)
          }}
        />
        <Select
          label="Demand window"
          value={window}
          options={windows}
          onChange={(e) => {
            const next = e.target.value as DemandWindow
            setWindow(next)
            if (next !== 'forecast' && range.end > centralToday()) {
              const d = preferredDate(centralToday(), previousDay(centralToday()))
              setRange({ start: d, end: d })
            }
            setPage(1)
          }}
        />
        <Button variant="text" onClick={reset}>
          Reset filters
        </Button>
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
      </div>
      {window === 'forecast' && (
        <Alert tone="info" title="Forecast window">
          Select up to seven calendar days, through {maxDate}. Future days use the latest available
          publication from today; actual demand and variance remain unavailable.
        </Alert>
      )}
      <DataSource
        source={eia ? 'EIA historical system demand' : 'ERCOT hourly demand'}
        updated={
          day?.source === 'EIA'
            ? day.retrievedAt
            : day?.actualRetrievedAt || day?.forecastRetrievedAt || undefined
        }
        publication={
          days.length === 1 && day?.source === 'ERCOT'
            ? (day.forecastPublication ?? undefined)
            : undefined
        }
        stale={stale}
      />
      <p className="overview-note">
        {scope} · {granularity === 'daily' ? 'Daily average MW' : 'Hourly demand MW'} ·{' '}
        {eia ? 'EIA UTC hour endings converted to CT' : 'CT hour ending'} · Not for operational use.
      </p>
      {!valid && <Alert tone="error" title="Choose a valid date range of up to seven days" />}
      {valid && request.isPending && <p role="status">Retrieving demand readings…</p>}
      {valid && request.isError && (
        <Alert
          tone="error"
          title={
            stale
              ? 'Refresh failed — showing previously retrieved data'
              : 'Unable to retrieve demand data'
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
          {request.error?.message}
        </Alert>
      )}
      {!!failedDates.length && (
        <Alert
          tone="error"
          title="Some dates could not be retrieved"
          action={
            <Button
              onClick={() => {
                void request.refetch()
              }}
            >
              Retry range
            </Button>
          }
        >
          {failedDates.join(', ')}. Available dates are shown; range totals and peak demand do not
          include failed dates.
        </Alert>
      )}
      {days.flatMap((d) =>
        d.source === 'ERCOT'
          ? d.warnings.map((warning) => (
              <Alert key={`${d.date}-${warning}`} title={`Data coverage · ${d.date}`}>
                {warning}
              </Alert>
            ))
          : [],
      )}
      {days
        .filter((d) => !d.readings.length)
        .map((d) => (
          <Alert key={d.date} title={`No source readings · ${d.date}`} />
        ))}
      {valid && request.data && !normalDay && (
        <Alert title="Incomplete or irregular day">
          Daily averages require complete coverage of the expected 23, 24 or 25 hourly intervals.
        </Alert>
      )}
      {rows.length ? (
        <>
          <Card
            description={`${date} · ${scope} · ${granularity === 'daily' ? 'Daily average' : 'Hourly period'} · MW`}
          >
            <DemandChart points={chartPoints} title="Electricity demand" />
            {latest && (
              <p className="overview-note">
                Latest period: Actual{' '}
                {latest.actual === null ? 'Unavailable' : formatMW(latest.actual)} · Forecast{' '}
                {latest.forecast === null ? 'Unavailable' : formatMW(latest.forecast)} ·{' '}
                {latest.variance === null
                  ? 'Variance unavailable'
                  : `${signed(latest.variance)}% variance`}
                .
              </p>
            )}
          </Card>
          <div className="demand-summary">
            <Card>
              <PercentageVariance rows={rows} />
            </Card>
            <MetricCard
              label="Peak reported demand"
              value={peak?.actual == null ? '—' : formatMW(peak.actual)}
              state={peak?.actual == null ? 'unavailable' : stale ? 'stale' : 'ready'}
              detail={`Available hourly maximum · ${peak?.label ?? '—'} · ${scope}. Previous-day comparison unavailable.`}
            />
          </div>
          <Card
            heading="Demand readings"
            description={`${rows.length} ${granularity === 'hourly' ? 'hourly periods' : 'daily periods'} · ${scope}`}
          >
            <DataTable
              rows={sorted.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)}
              columns={columns}
              rowKey={(r) => r.id}
              caption="Demand readings"
              sort={sort}
              onSortChange={(v) => {
                setSort(v)
                setPage(1)
              }}
            />
            <Pagination
              page={currentPage}
              pageSize={PAGE_SIZE}
              total={rows.length}
              onChange={setPage}
            />
          </Card>
        </>
      ) : (
        valid &&
        !request.isPending &&
        !request.isError && (
          <Card>
            <EmptyState
              title="No readings available"
              description="Choose another reporting date or weather zone."
              action={<Button onClick={reset}>Reset filters</Button>}
            />
          </Card>
        )
      )}
      <footer className="overview-note">
        {eia
          ? 'EIA UTC hour endings converted to Central Time. Hourly MWh is expressed as average MW over one hour.'
          : `ERCOT · ${date} · prior-day publication for historical dates; current-day publication for future dates. Hour ending 24:00 is midnight at the end of the operating day.`}{' '}
        Missing readings are not zero-filled.
      </footer>
    </div>
  )
}
