import { readPreferences, preferredDate } from '../data/workspacePreferences'
import { formatDemand, formatPublication, formatRetrieved } from '../data/live/displayFormat'
import { useState } from 'react'
import { Download } from 'lucide-react'
import { Alert, Badge, Button, Card, EmptyState } from '../components/ui'
import {
  WeatherZoneSelect,
  Select,
  DateRangePicker,
  Pagination,
  type WeatherZone,
  type TableColumn,
  type TableSort,
} from '../components/interactive'
import { DataTable } from '../components/interactive/DataTable'
import { sortRows } from '../components/interactive/tableUtils'
import { signed } from '../data/live/metrics'
import { centralToday, previousDay } from '../data/live/overview'
import { rangeDates, rangeLabel } from '../data/live/dateRange'
import { rangeReportRows } from '../data/live/rangeMetrics'
import { useDemandRange } from '../hooks/useDemandRange'
import type { Granularity } from '../data/live/types'
import { liveReportCSV, type LiveReportRow, type ReportSource } from '../data/live/reports'
import '../styles/reports.css'

const PAGE_SIZE = 12
const defaultSort: TableSort = { key: 'period', direction: 'asc' }
const number = (v: number | null) => (v === null ? '—' : formatDemand(v))
const columns: TableColumn<LiveReportRow>[] = [
  { key: 'period', label: 'Period', render: (r) => r.period, sortValue: (r) => r.order },
  { key: 'scope', label: 'Weather zone', render: (r) => r.scope, sortValue: (r) => r.scope },
  {
    key: 'actual',
    label: 'Actual (MW)',
    numeric: true,
    render: (r) => number(r.actual),
    sortValue: (r) => r.actual,
  },
  {
    key: 'forecast',
    label: 'Forecast (MW)',
    numeric: true,
    render: (r) => number(r.forecast),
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
export function Reports() {
  const [range, setRange] = useState(() => {
    const date = preferredDate(centralToday(), previousDay(centralToday()))
    return { start: date, end: date }
  })
  const date = rangeLabel(range)
  const [zones, setZones] = useState<WeatherZone[]>(() => readPreferences().zones)
  const [source, setSource] = useState<ReportSource>(() => readPreferences().source)
  const [granularity, setGranularity] = useState<Granularity>(() => readPreferences().granularity)
  const [sort, setSort] = useState<TableSort>(defaultSort)
  const [page, setPage] = useState(1)
  const [feedback, setFeedback] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const changed = () => {
    setPage(1)
    setFeedback('idle')
  }
  const reset = () => {
    setRange({
      start: preferredDate(centralToday(), previousDay(centralToday())),
      end: preferredDate(centralToday(), previousDay(centralToday())),
    })
    setZones(readPreferences().zones)
    setSource(readPreferences().source)
    setGranularity(readPreferences().granularity)
    setSort(defaultSort)
    changed()
  }
  const valid = rangeDates(range).length > 0
  const request = useDemandRange(source === 'ercot' ? 'ERCOT' : 'EIA', range)
  const days = valid ? (request.data?.days ?? []) : []
  const failedDates = valid ? (request.data?.failedDates ?? []) : []
  const day = days[days.length - 1]
  const stale = !!day && request.isError
  const rows = rangeReportRows(days, zones, granularity, stale)
  const sorted = sortRows(rows, columns, sort)
  const currentPage = Math.min(page, Math.max(1, Math.ceil(rows.length / PAGE_SIZE)))
  const exportReport = () => {
    if (failedDates.length || !rows.length || feedback === 'loading' || request.isFetching) return
    setFeedback('loading')
    // Yield one frame so the loading state can be painted before generating the file.
    window.requestAnimationFrame(() =>
      window.requestAnimationFrame(() => {
        let url: string | undefined
        let anchor: HTMLAnchorElement | undefined
        try {
          url = URL.createObjectURL(
            new Blob([liveReportCSV(sorted, granularity)], { type: 'text/csv;charset=utf-8' }),
          )
          anchor = document.createElement('a')
          anchor.href = url
          anchor.download = `gridsight-${source}-${range.start}_${range.end}-${granularity}.csv`
          document.body.append(anchor)
          anchor.click()
          setFeedback('success')
        } catch {
          setFeedback('error')
        } finally {
          anchor?.remove()
          if (url) {
            const objectUrl = url
            window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
          }
        }
      }),
    )
  }
  const busy = feedback === 'loading'
  return (
    <div className="reports-page">
      {valid && request.isError && (
        <Alert
          tone="error"
          title={stale ? 'Refresh failed — cached readings shown' : 'Data retrieval failed'}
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
          {request.error?.message}
        </Alert>
      )}
      {!!failedDates.length && (
        <Alert
          tone="error"
          title="Some report dates could not be retrieved"
          action={
            <Button
              variant="secondary"
              onClick={() => {
                void request.refetch()
              }}
            >
              Retry range
            </Button>
          }
        >
          {failedDates.join(', ')}. Preview shows available dates. Export is disabled until all
          selected dates respond.
        </Alert>
      )}
      {!valid && (
        <Alert tone="info" title="Choose a valid date">
          Select one to seven days, no later than today.
        </Alert>
      )}
      <Card
        heading="Create a demand report"
        description="Configure your report and export the selected readings as CSV."
      >
        <div className="reports-filters">
          <Select
            label="Data source"
            value={source}
            disabled={busy}
            options={[
              { value: 'ercot', label: 'ERCOT' },
              { value: 'eia', label: 'EIA · system only' },
            ]}
            onChange={(e) => {
              setSource(e.target.value as ReportSource)
              changed()
            }}
          />
          <DateRangePicker
            value={range}
            min="2000-01-02"
            max={centralToday()}
            disabled={busy}
            onChange={(v) => {
              setRange(v)
              changed()
            }}
          />
          <WeatherZoneSelect
            value={zones}
            disabled={busy}
            systemOnly={source === 'eia'}
            onChange={(v) => {
              setZones(v)
              changed()
            }}
          />
          <Select
            label="Granularity"
            value={granularity}
            disabled={busy}
            options={[
              { value: 'hourly', label: 'Hourly' },
              { value: 'daily', label: 'Daily average' },
            ]}
            onChange={(e) => {
              setGranularity(e.target.value as Granularity)
              changed()
            }}
          />
        </div>
        <div className="reports-actions">
          <Button variant="text" disabled={busy} onClick={reset}>
            Reset filters
          </Button>
          <Button
            variant="secondary"
            disabled={!valid || busy}
            loading={valid && request.isFetching}
            onClick={() => {
              changed()
              void request.refetch()
            }}
          >
            Refresh data
          </Button>
          <Button
            disabled={!!failedDates.length || !rows.length || request.isFetching}
            loading={busy}
            loadingLabel="Preparing CSV…"
            onClick={exportReport}
          >
            <Download size={18} aria-hidden="true" /> Export CSV
          </Button>
        </div>
        <p className="gs-muted">
          CSV includes every selected reading, not just the current preview page. Missing values are
          blank. Daily demand is average MW.
        </p>
      </Card>
      {feedback === 'success' && (
        <Alert tone="success" title="CSV download requested">
          {rows.length} readings included. Check your browser downloads.
        </Alert>
      )}
      {feedback === 'error' && (
        <Alert
          tone="error"
          title="Could not prepare CSV"
          action={
            <Button variant="secondary" onClick={exportReport}>
              Retry
            </Button>
          }
        >
          Try exporting again.
        </Alert>
      )}
      <Card
        heading="Report preview"
        description={`${date} · ${rows.length} readings · ${source.toUpperCase()} · ${granularity === 'hourly' ? 'Hourly' : 'Daily average'}`}
      >
        {valid && request.isPending ? (
          <p role="status">Loading readings…</p>
        ) : rows.length ? (
          <>
            <DataTable
              rows={sorted.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)}
              columns={columns}
              rowKey={(r) => r.id}
              caption="Demand report preview"
              sort={sort}
              onSortChange={(v) => {
                setSort(v)
                changed()
              }}
            />
            <Pagination
              page={currentPage}
              pageSize={PAGE_SIZE}
              total={rows.length}
              onChange={setPage}
            />
          </>
        ) : (
          <EmptyState
            title="No readings available"
            description="No readings returned for the selected range and scope."
            action={<Button onClick={reset}>Reset filters</Button>}
          />
        )}
      </Card>
      <Card className="reports-metadata">
        <p>
          <strong>Data source:</strong> {source.toUpperCase()}{' '}
          {stale ? '· Stale cached readings' : ''}
        </p>
        {day && (
          <p>
            Last retrieved:{' '}
            {formatRetrieved(
              day.source === 'ERCOT'
                ? day.actualRetrievedAt || day.forecastRetrievedAt
                : day.retrievedAt,
            )}
          </p>
        )}
        {days.map((d) => (
          <div key={d.date}>
            <p>
              {d.date}: {d.readings.length} normalized periods
              {d.source === 'ERCOT'
                ? ` · Forecast publication: ${formatPublication(d.forecastPublication)}`
                : ''}
            </p>
            {d.source === 'ERCOT' && d.warnings.map((w) => <p key={w}>{w}</p>)}
          </div>
        ))}
        {source === 'eia' && (
          <p>EIA UTC hour endings converted to Central Time. Hourly MWh expressed as average MW.</p>
        )}
        <p className="gs-muted">
          ERCOT hour ending 24:00 is midnight on the following calendar day. Ambiguous timestamps
          remain blank. System totals and individual weather zones are separate scopes; do not sum
          them together.
        </p>
      </Card>
    </div>
  )
}
