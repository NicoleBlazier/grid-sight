const required = ['ERCOT_USERNAME', 'ERCOT_PASSWORD', 'ERCOT_SUBSCRIPTION_KEY', 'EIA_API_KEY']
export default async function handler(request) {
  if (request.method !== 'GET')
    return new Response(null, { status: 405, headers: { Allow: 'GET' } })
  const configured = required.every((key) => Boolean(process.env[key]?.trim()))
  return Response.json(
    { status: configured ? 'ready' : 'configuration_missing' },
    {
      status: configured ? 200 : 503,
      headers: { 'Cache-Control': 'no-store' },
    },
  )
}
