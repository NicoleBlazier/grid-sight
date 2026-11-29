const endpoint =
  'https://ercotb2c.b2clogin.com/ercotb2c.onmicrosoft.com/B2C_1_PUBAPI-ROPC-FLOW/oauth2/v2.0/token'
const clientId = 'fec253ea-0d06-4272-a5e6-b478baeecd70'
let cached = null
let pending = null
export async function getErcotToken() {
  if (cached && Date.now() < cached.expiry - 60000) return cached.token
  if (pending) return pending
  pending = authenticate()
  try {
    return await pending
  } finally {
    pending = null
  }
}
async function authenticate() {
  const username = process.env.ERCOT_USERNAME
  const password = process.env.ERCOT_PASSWORD
  if (!username || !password) throw new Error('ERCOT configuration missing')
  const body = new URLSearchParams({
    username,
    password,
    grant_type: 'password',
    scope: `openid ${clientId} offline_access`,
    client_id: clientId,
    response_type: 'id_token',
  })
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
    signal: AbortSignal.timeout(10000),
  })
  if (!response.ok) throw new Error('ERCOT authentication failed')
  const data = await response.json()
  if (typeof data.id_token !== 'string' || !data.id_token) throw new Error('ERCOT token missing')
  let expiry = 0
  try {
    expiry =
      Number(JSON.parse(Buffer.from(data.id_token.split('.')[1], 'base64url').toString()).exp) *
      1000
  } catch {
    /* Do not cache unknown expiry. */
  }
  cached = Number.isFinite(expiry) && expiry > Date.now() ? { token: data.id_token, expiry } : null
  return data.id_token
}
export function invalidateErcotToken() {
  cached = null
}
