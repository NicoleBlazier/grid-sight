import { centralToday } from './overview'
import { centralDayHours, expectedErcotKeys, eiaPeriods } from './timeCoverage'
import { WEATHER_ZONES } from '../../components/interactive/weatherZones'
import type { DemandValues, EiaDay, ErcotDay, LiveReading } from './types'
type Obj = Record<string, unknown>
function object(value: unknown): Obj {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid response object')
  return value as Obj
}
function str(v: unknown): string {
  if (typeof v !== 'string' || !v) throw new Error('Invalid text field')
  return v
}
function date(v: unknown): string {
  const s = str(v)
  const d = new Date(`${s}T00:00:00Z`)
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(s) ||
    !Number.isFinite(d.valueOf()) ||
    d.toISOString().slice(0, 10) !== s
  )
    throw new Error('Invalid date')
  return s
}
function flag(v: unknown): boolean {
  if (typeof v !== 'boolean') throw new Error('Invalid flag')
  return v
}
function number(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null
  if (
    typeof v !== 'number' &&
    (typeof v !== 'string' || !/^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(v))
  )
    throw new Error('Invalid numeric reading')
  const n = Number(v)
  if (!Number.isFinite(n)) throw new Error('Invalid numeric reading')
  return n
}
function hour(v: unknown): number {
  const s = str(v)
  if (!/^(?:0?[1-9]|1\d|2[0-4]):00$/.test(s)) throw new Error('Invalid hour ending')
  return Number(s.split(':')[0])
}
function report(raw: unknown, kind: string, names: string[]) {
  const p = object(raw)
  if (
    p.source !== 'ERCOT' ||
    p.kind !== kind ||
    !Array.isArray(p.fields) ||
    !Array.isArray(p.data) ||
    p.recordCount !== p.data.length
  )
    throw new Error('Invalid ERCOT envelope')
  const fields = p.fields.map((f) => str(object(f).name))
  if (new Set(fields).size !== fields.length || names.some((n) => !fields.includes(n)))
    throw new Error('Unexpected ERCOT field definitions')
  const rows = p.data.map((r) => {
    if (!Array.isArray(r) || r.length !== fields.length) throw new Error('Invalid ERCOT row')
    return Object.fromEntries(fields.map((f, i) => [f, r[i]])) as Obj
  })
  return { date: date(p.date), retrievedAt: str(p.retrievedAt), rows }
}
const actualNames = [
  'operatingDay',
  'hourEnding',
  'coast',
  'east',
  'farWest',
  'north',
  'northC',
  'southern',
  'southC',
  'west',
  'total',
  'DSTFlag',
]
const forecastNames = [
  'postedDatetime',
  'deliveryDate',
  'hourEnding',
  'coast',
  'east',
  'farWest',
  'north',
  'northCentral',
  'southCentral',
  'southern',
  'west',
  'systemTotal',
  'model',
  'inUseFlag',
  'DSTFlag',
]
function values(row: Obj, actual: boolean): DemandValues {
  return Object.fromEntries(
    WEATHER_ZONES.map(({ value: z }) => [
      z,
      number(
        row[
          actual && z === 'northCentral' ? 'northC' : actual && z === 'southCentral' ? 'southC' : z
        ],
      ),
    ]),
  ) as DemandValues
}
type Side = { hour: number; dstFlag: boolean; total: number | null; zones: DemandValues }
function identity(row: Side) {
  return `${row.hour}-${row.dstFlag ? '1' : '0'}`
}
function unique(rows: Side[]) {
  const map = new Map<string, Side>()
  for (const row of rows) {
    const k = identity(row)
    if (map.has(k)) throw new Error('Duplicate ERCOT hour identity')
    map.set(k, row)
  }
  return map
}
export function normalizeErcot(
  actualRaw: unknown,
  forecastRaw: unknown,
  requestedDate?: string,
): ErcotDay {
  if (actualRaw === null && forecastRaw === null) throw new Error('No ERCOT responses available')
  const missing = {
    date: requestedDate ? date(requestedDate) : '',
    retrievedAt: '',
    rows: [] as Obj[],
  }
  const a = actualRaw === null ? missing : report(actualRaw, 'actual', actualNames)
  const f = forecastRaw === null ? missing : report(forecastRaw, 'forecast', forecastNames)
  if (a.date !== f.date) throw new Error('ERCOT dates differ')
  const prior = new Date(`${a.date}T00:00:00Z`)
  prior.setUTCDate(prior.getUTCDate() - 1)
  const previous = prior.toISOString().slice(0, 10)
  const forecastRetrieval = new Date(f.retrievedAt)
  const today = Number.isFinite(forecastRetrieval.valueOf())
    ? centralToday(forecastRetrieval)
    : centralToday()
  const future = a.date > today
  const publicationDay = future ? today : previous
  const actual = unique(
    a.rows.map((r) => {
      if (r.operatingDay !== a.date) throw new Error('Unexpected actual date')
      return {
        hour: hour(r.hourEnding),
        dstFlag: flag(r.DSTFlag),
        total: number(r.total),
        zones: values(r, true),
      }
    }),
  )
  const groups = new Map<string, { publication: string; model: string; rows: Side[] }>()
  for (const r of f.rows) {
    if (r.deliveryDate !== a.date) throw new Error('Unexpected forecast date')
    if (!flag(r.inUseFlag)) continue
    const publication = str(r.postedDatetime),
      model = str(r.model)
    if (
      !publication.startsWith(`${publicationDay}T`) ||
      !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?$/.test(publication)
    )
      throw new Error('Unexpected forecast publication')
    const key = JSON.stringify([publication, model])
    const group = groups.get(key) ?? { publication, model, rows: [] }
    group.rows.push({
      hour: hour(r.hourEnding),
      dstFlag: flag(r.DSTFlag),
      total: number(r.systemTotal),
      zones: values(r, false),
    })
    groups.set(key, group)
  }
  const ordered = [...groups.values()].sort((x, y) => y.publication.localeCompare(x.publication))
  const selected = ordered[0]
  if (
    selected &&
    ordered.some((g) => g.publication === selected.publication && g.model !== selected.model)
  )
    throw new Error('Ambiguous selected forecast model')
  const forecast = unique(selected?.rows ?? [])
  const warnings: string[] = []
  if (future)
    warnings.push('Future operating day: actual demand and variance are not yet available.')
  else if (actualRaw === null)
    warnings.push(
      'Actual demand request failed. Actual readings and comparisons are unavailable; forecast readings are retained.',
    )
  if (forecastRaw === null)
    warnings.push(
      'Forecast request failed. Forecast readings and comparisons are unavailable; actual readings are retained.',
    )
  const expected = centralDayHours(a.date)
  if (!future && actual.size !== expected)
    warnings.push(`Actual coverage: ${actual.size} of ${expected} expected hourly intervals.`)
  if (forecast.size !== expected)
    warnings.push(
      `Latest ${future ? 'current-day' : 'prior-day'} forecast coverage: ${forecast.size} of ${expected} expected hourly intervals.`,
    )
  const expectedKeys = expectedErcotKeys(a.date)
  const keys = new Set([...actual.keys(), ...forecast.keys()])
  if ([...keys].some((k) => !expectedKeys.includes(k)))
    throw new Error('Unexpected ERCOT hour identity for operating date')
  if (expected === 25)
    warnings.push(
      'Repeated HE02 intervals are retained by DSTFlag; exact UTC offsets and ordering are not verified.',
    )
  if (keys.size > 0) {
    const absent = expectedKeys.filter((k) => !keys.has(k))
    if (absent.length)
      warnings.push(
        `${absent.length} hourly intervals missing from both responses; displayed as unavailable.`,
      )
    absent.forEach((k) => keys.add(k))
  }
  const readings: LiveReading[] = [...keys]
    .map((k) => {
      const x = actual.get(k),
        y = forecast.get(k),
        row = x ?? y ?? { hour: Number(k.split('-')[0]), dstFlag: false }
      return {
        id: `${a.date}-HE${k}`,
        date: a.date,
        hour: row.hour,
        dstFlag: row.dstFlag,
        actual: x?.total ?? null,
        forecast: y?.total ?? null,
        zones: Object.fromEntries(
          WEATHER_ZONES.map(({ value: z }) => [
            z,
            { actual: x?.zones[z] ?? null, forecast: y?.zones[z] ?? null },
          ]),
        ) as LiveReading['zones'],
      }
    })
    .sort((x, y) => x.hour - y.hour || Number(x.dstFlag) - Number(y.dstFlag))
  return {
    source: 'ERCOT',
    date: a.date,
    readings,
    forecastPublication: selected?.publication ?? null,
    forecastModel: selected?.model ?? null,
    actualRetrievedAt: a.retrievedAt,
    forecastRetrievedAt: f.retrievedAt,
    warnings,
  }
}
export function normalizeEia(raw: unknown): EiaDay {
  const p = object(raw),
    day = date(p.date)
  if (
    p.source !== 'EIA' ||
    p.kind !== 'historical' ||
    p.frequency !== 'hourly' ||
    p.periodConvention !== 'utc-hour-ending' ||
    !Array.isArray(p.data) ||
    p.recordCount !== p.data.length
  )
    throw new Error('Invalid EIA envelope')
  const seen = new Set<string>()
  const readings = p.data
    .map((item) => {
      const r = object(item),
        period = str(r.period)
      if (
        r.respondent !== 'ERCO' ||
        r.type !== 'D' ||
        r['value-units'] !== 'megawatthours' ||
        !eiaPeriods(day).includes(period) ||
        !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3])$/.test(period) ||
        seen.has(period)
      )
        throw new Error('Invalid EIA reading')
      seen.add(period)
      const energyMWh = number(r.value)
      return { period, energyMWh, averageMW: energyMWh }
    })
    .sort((x, y) => x.period.localeCompare(y.period))
  return {
    source: 'EIA',
    date: day,
    retrievedAt: str(p.retrievedAt),
    periodConvention: 'utc-hour-ending',
    readings,
  }
}
