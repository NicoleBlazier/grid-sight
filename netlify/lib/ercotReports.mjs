import { responseCache } from './responseCache.mjs'
import { getErcotToken, invalidateErcotToken } from './ercot.mjs'

const base = 'https://api.ercot.com/api/public-reports'
const reports = {
  actual: 'np6-345-cd/act_sys_load_by_wzn',
  forecast: 'np3-565-cd/lf_by_model_weather_zone',
}
const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
const json = (statusCode, body) => ({ statusCode, headers, body: JSON.stringify(body) })

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const d = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === value
}
function previousDay(value) {
  const date = new Date(`${value}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() - 1)
  return date.toISOString().slice(0, 10)
}

function centralToday(now = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Chicago',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}
function addDays(value, count) {
  const d = new Date(`${value}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + count)
  return d.toISOString().slice(0, 10)
}

async function requestPage(kind, params) {
  const key = process.env.ERCOT_SUBSCRIPTION_KEY
  if (!key) throw new Error('ERCOT configuration missing')
  const url = `${base}/${reports[kind]}?${params}`
  for (let attempt = 0; attempt < 2; attempt++) {
    const token = await getErcotToken()
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Ocp-Apim-Subscription-Key': key,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(10000),
    })
    if (response.status === 401 && attempt === 0) {
      invalidateErcotToken()
      continue
    }
    if (!response.ok) throw new Error(`ERCOT report HTTP ${response.status}`)
    return response.json()
  }
  throw new Error('ERCOT report authentication failed')
}

export async function demandHandler(event, kind) {
  if (event.httpMethod !== 'GET') return json(405, { error: 'GET required' })
  const date = event.queryStringParameters?.date
  if (!validDate(date) || date < '2000-01-02')
    return json(400, { error: 'Provide date=YYYY-MM-DD' })
  const today = centralToday()
  if (date > addDays(today, 6) || (kind === 'actual' && date > today))
    return json(400, { error: 'Date outside supported reporting window' })
  const prior = date > today ? today : previousDay(date)
  const params = new URLSearchParams(
    kind === 'actual'
      ? { operatingDayFrom: date, operatingDayTo: date }
      : {
          deliveryDateFrom: date,
          deliveryDateTo: date,
          postedDatetimeFrom: `${prior}T00:00:00`,
          postedDatetimeTo: `${prior}T23:59:59`,
          inUseFlag: 'true',
        },
  )
  params.set('size', kind === 'actual' ? '100' : '1000')
  params.set('page', '1')
  const ttl =
    kind === 'forecast' && date >= today ? 60000 : date >= previousDay(today) ? 300000 : 900000
  // Include publication window in key so a Central midnight rollover cannot reuse an older selection.
  return responseCache(`ercot:${kind}:${date}:${prior}`, ttl, async () => {
    try {
      const first = await requestPage(kind, params)
      const pages = first._meta?.totalPages
      if (
        !Array.isArray(first.data) ||
        !Array.isArray(first.fields) ||
        !Number.isInteger(pages) ||
        pages < 0 ||
        pages > 10
      )
        throw new Error('Unexpected report structure or pagination limit')
      const data = [...first.data]
      for (let page = 2; page <= pages; page++) {
        params.set('page', String(page))
        const next = await requestPage(kind, params)
        if (
          !Array.isArray(next.data) ||
          next._meta?.currentPage !== page ||
          next._meta?.totalPages !== pages ||
          JSON.stringify(next.fields) !== JSON.stringify(first.fields)
        )
          throw new Error('Unexpected report page')
        data.push(...next.data)
      }
      if (data.length !== first._meta?.totalRecords) throw new Error('Incomplete report pagination')
      return json(200, {
        source: 'ERCOT',
        kind,
        date,
        recordCount: data.length,
        pages,
        fields: first.fields,
        data,
        retrievedAt: new Date().toISOString(),
      })
    } catch (error) {
      // Never return upstream bodies, URLs, tokens or credential values.
      const message = error instanceof Error ? error.message : ''
      const safe =
        /^(ERCOT report HTTP \d{3}|ERCOT authentication failed|ERCOT configuration missing|ERCOT token missing|Unexpected report structure or pagination limit|Unexpected report page|Incomplete report pagination)$/.test(
          message,
        )
          ? message
          : 'ERCOT request failed or timed out'
      return json(502, { error: safe })
    }
  })
}
