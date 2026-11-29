# Testing

Run `npm run build`, `npm run lint`, `node --experimental-strip-types --test tests/*.test.mjs` and `npm audit --omit=dev`. On November 29, 2026 all 15 tests passed: display formatting (4), rate limit (4), refresh policy (4), response cache (3). Build and lint passed. Functional and four-browser testing were reported complete by the developer; tablet approved, mobile refinements reviewed. Automated accessibility passed all five pages.

## Source and CSV regression cases

| Operating day | ERCOT/EIA expected hourly count | ERCOT all-scopes export |
| ------------- | ------------------------------: | ----------------------: |
| 2026-11-27    |                              24 |                     216 |
| 2026-03-08    |                              23 |                     207 |
| 2026-11-01    |                              25 |                     225 |

Source counts verified for both providers. Normal and spring ERCOT CSV reviewed; spring offset column intentionally blank. Fall ERCOT and three EIA CSV checks deferred. Verify daily aggregates, duplicate identities, exact offset mapping, missing values and full selection export.

Use mocked requests or browser request blocking for errors and 429; never flood live providers. Verify partial actual/forecast, both failed, failed range dates, empty states and recovery. Local ERCOT/EIA MISS then HIT verified; ERCOT retrieval timestamp preserved. Production cache/rate limit and live refresh checks remain. Test direct routes, all filters, workspace preferences, charts, drawer, mobile overflow and keyboard/screen-reader operation.
