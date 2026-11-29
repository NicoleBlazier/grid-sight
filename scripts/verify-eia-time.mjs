// Run locally: node --env-file=.env scripts/verify-eia-time.mjs
// Only print the hourly metadata; never print request URLs, credentials or error bodies.
const key = process.env.EIA_API_KEY
if (!key) {
  console.error('EIA_API_KEY is missing')
  process.exit(1)
}
try {
  const url = new URL('https://api.eia.gov/v2/electricity/rto/region-data/')
  url.searchParams.set('api_key', key)
  const response = await fetch(url, { signal: AbortSignal.timeout(15000), redirect: 'error' })
  if (!response.ok) throw new Error(`Metadata request failed (HTTP ${response.status})`)
  const payload = await response.json()
  const hourly = payload?.response?.frequency?.find?.((f) => f.id === 'hourly')
  if (!hourly || typeof hourly.description !== 'string')
    throw new Error('Hourly metadata unavailable')
  console.log(
    JSON.stringify(
      {
        frequency: 'hourly',
        description: hourly.description,
        format: typeof hourly.format === 'string' ? hourly.format : null,
      },
      null,
      2,
    ),
  )
} catch {
  console.error('EIA metadata verification failed. Check connectivity and key configuration.')
  process.exitCode = 1
}
