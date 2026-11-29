import { eiaDemandHandler } from '../lib/eia.mjs'
import { withRateLimit } from '../lib/rateLimit.mjs'
export const handler = withRateLimit(eiaDemandHandler)
