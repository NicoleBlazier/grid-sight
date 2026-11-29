import { demandHandler } from '../lib/ercotReports.mjs'
import { withRateLimit } from '../lib/rateLimit.mjs'
export const handler = withRateLimit((event) => demandHandler(event, 'forecast'))
