import { responseCache } from './responseCache.mjs'
const endpoint = 'https://api.eia.gov/v2/electricity/rto/region-data/data/'
const json = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  body: JSON.stringify(body),
})
function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}
const central = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Chicago',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
function midnight(date) {
  const base = Date.parse(`${date}T00:00:00Z`)
  const matches = [5, 6]
    .map((h) => base + h * 3600000)
    .filter((ms) => central.format(new Date(ms)).replace(' ', 'T') === `${date}T00:00`)
  if (matches.length !== 1) throw new Error('Invalid Central midnight')
  return matches[0]
}
export function eiaPeriods(date) {
  const next = new Date(Date.parse(`${date}T00:00:00Z`) + 86400000).toISOString().slice(0, 10)
  const start = midnight(date),
    end = midnight(next)
  return Array.from({ length: (end - start) / 3600000 }, (_, i) =>
    new Date(start + (i + 1) * 3600000).toISOString().slice(0, 13),
  )
}
export async function eiaDemandHandler(event) {
  if (event.httpMethod !== 'GET')
    return {
      ...json(405, { error: 'GET required' }),
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', Allow: 'GET' },
    }
  const date = event.queryStringParameters?.date
  if (!validDate(date)) return json(400, { error: 'Provide date=YYYY-MM-DD' })
  const key = process.env.EIA_API_KEY
  if (!key) return json(503, { error: 'EIA configuration missing' })
  const periods = eiaPeriods(date)
  const params = new URLSearchParams({
    api_key: key,
    frequency: 'hourly',
    'data[0]': 'value',
    'facets[respondent][]': 'ERCO',
    'facets[type][]': 'D',
    start: periods[0],
    end: periods.at(-1),
    'sort[0][column]': 'period',
    'sort[0][direction]': 'asc',
    offset: '0',
    length: '100',
  })
  const today = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Chicago',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
  const yesterday = new Date(Date.parse(`${today}T00:00:00Z`) - 86400000).toISOString().slice(0, 10)
  return responseCache(`eia:historical:${date}`, date >= yesterday ? 300000 : 900000, async () => {
    try {
      const response = await fetch(`${endpoint}?${params}`, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(10000),
        redirect: 'error',
      })
      if (!response.ok) return json(502, { error: `EIA report HTTP ${response.status}` })
      const payload = await response.json()
      const report = payload?.response
      const total = Number(report?.total)
      if (
        !Array.isArray(report?.data) ||
        !/^\d+$/.test(String(report.total)) ||
        !Number.isSafeInteger(total) ||
        total !== report.data.length ||
        total > 100
      )
        return json(502, { error: 'Unexpected EIA response or incomplete retrieval' })
      if (Array.isArray(payload.warnings) && payload.warnings.length)
        return json(502, { error: 'EIA returned a response warning; data not accepted' })
      const seen = new Set()
      const data = []
      for (const row of report.data) {
        if (
          row?.respondent !== 'ERCO' ||
          row.type !== 'D' ||
          typeof row.period !== 'string' ||
          !periods.includes(row.period) ||
          !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3])$/.test(row.period) ||
          seen.has(row.period) ||
          row['value-units'] !== 'megawatthours'
        )
          return json(502, { error: 'Unexpected EIA reading structure' })
        seen.add(row.period)
        data.push({
          period: row.period,
          respondent: row.respondent,
          'respondent-name': row['respondent-name'],
          type: row.type,
          'type-name': row['type-name'],
          value: row.value ?? null,
          'value-units': row['value-units'],
        })
      }
      // Never echo request.params, URLs, upstream error messages or credentials.
      return json(200, {
        source: 'EIA',
        kind: 'historical',
        date,
        recordCount: data.length,
        coverage:
          data.length === periods.length
            ? 'complete-periods'
            : data.length === 0
              ? 'empty'
              : 'partial-periods',
        frequency: 'hourly',
        periodConvention: 'utc-hour-ending',
        data,
        retrievedAt: new Date().toISOString(),
      })
    } catch {
      return json(502, { error: 'EIA request failed or timed out' })
    }
  })
}
