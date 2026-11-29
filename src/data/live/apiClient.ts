import { cooldownRemaining, recordRateLimit } from './refreshPolicy'
import { centralToday } from './overview'
import { normalizeErcot, normalizeEia } from './normalize'
import type { ErcotDay, EiaDay } from './types'

type Endpoint = 'ercot-actual' | 'ercot-forecast' | 'eia-demand'

export class ApiRequestError extends Error {
  readonly status: number | null
  constructor(message: string, status: number | null = null) {
    super(message)
    this.name = 'ApiRequestError'
    this.status = status
  }
}

export function isDemandDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < '2000-01-02') return false
  const value = new Date(`${date}T00:00:00Z`)
  return Number.isFinite(value.getTime()) && value.toISOString().slice(0, 10) === date
}

async function request(endpoint: Endpoint, date: string, signal?: AbortSignal): Promise<unknown> {
  if (!isDemandDate(date)) throw new ApiRequestError('Choose a valid reporting date.', 400)
  const remaining = cooldownRemaining()
  if (remaining > 0)
    throw new ApiRequestError(
      `Too many requests. Try again in ${Math.ceil(remaining / 1000)} seconds.`,
      429,
    )
  let response: Response
  try {
    response = await fetch(`/.netlify/functions/${endpoint}?${new URLSearchParams({ date })}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
      cache: 'no-store',
      redirect: 'error',
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new ApiRequestError(
      'Could not reach the data service. Check your connection and try again.',
    )
  }
  if (response.status === 429) {
    recordRateLimit(response.headers.get('Retry-After'))
    throw new ApiRequestError(
      `Too many requests. Try again in ${Math.ceil(cooldownRemaining() / 1000)} seconds.`,
      429,
    )
  }
  if (!response.ok)
    throw new ApiRequestError(
      `Data service request failed (HTTP ${response.status}).`,
      response.status,
    )
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new ApiRequestError(
      'Expected JSON from the data service. Use the Netlify development server.',
    )
  }
  try {
    return (await response.json()) as unknown
  } catch (error) {
    if (signal?.aborted) throw error
    throw new ApiRequestError('The data service returned invalid JSON.')
  }
}

export async function fetchErcotDay(date: string, signal?: AbortSignal): Promise<ErcotDay> {
  async function side(endpoint: 'ercot-actual' | 'ercot-forecast') {
    const raw = await request(endpoint, date, signal)
    if (raw === null) throw new ApiRequestError('Empty ERCOT response.')
    // Validate each response independently before joining it to the other side.
    normalizeErcot(
      endpoint === 'ercot-actual' ? raw : null,
      endpoint === 'ercot-forecast' ? raw : null,
      date,
    )
    return raw
  }
  if (date > centralToday()) {
    return normalizeErcot(null, await side('ercot-forecast'), date)
  }
  const [actual, forecast] = await Promise.allSettled([
    side('ercot-actual'),
    side('ercot-forecast'),
  ])
  if (signal?.aborted) throw new DOMException('Request cancelled', 'AbortError')
  if (actual.status === 'rejected' && forecast.status === 'rejected') {
    if (forecast.reason instanceof ApiRequestError && forecast.reason.status === 429)
      throw forecast.reason
    if (actual.reason instanceof ApiRequestError) throw actual.reason
    throw new ApiRequestError('Both ERCOT demand services failed or returned invalid data.')
  }
  const day = normalizeErcot(
    actual.status === 'fulfilled' ? actual.value : null,
    forecast.status === 'fulfilled' ? forecast.value : null,
    date,
  )
  if (day.date !== date)
    throw new ApiRequestError('The response date does not match the requested date.', 400)
  return day
}

export async function fetchEiaDay(date: string, signal?: AbortSignal): Promise<EiaDay> {
  const day = normalizeEia(await request('eia-demand', date, signal))
  if (day.date !== date)
    throw new ApiRequestError('The response date does not match the requested date.', 400)
  return day
}
