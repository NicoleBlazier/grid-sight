# GridSight — Application Architecture

**Version:** 1.1 | **Date:** November 28, 2026\
**Status:** Implementation baseline; revised Figma and historical comparison validated; production readiness checks open.\
**Companion documents:** [API Data Dictionary](API-DATA-DICTIONARY.md) · [Data Mapping](DATA-MAPPING.md)

## 1. Purpose and scope

GridSight is a responsive, accessible electricity-demand analytics portfolio application. It demonstrates front-end engineering, data visualization, API integration, type-safe data processing and business reporting using public ERCOT data.

The November 28 Figma designs and `DATA-MAPPING.md` define the current product scope. They supersede the earlier proposal for separate generation, outage and pricing pages. All eight API samples were tested in Postman; only two are necessary for the initial demand workspace.

| Feature | MVP scope |
|---|---|
| Executive Overview | Demand KPIs, actual/forecast chart, weather-zone breakdown, notable deviations |
| Demand Analytics | Hourly comparison, variance, peak, sortable/paginated readings |
| Regional Performance | Zone summary, searchable/sortable regional table |
| Regional Detail | Accessible drawer using existing demand data |
| Reports | Configuration, preview and full valid-row CSV export |
| Settings | Deferred pending design; omit active navigation until implemented |
| Historical system-only demand | API-07 optional extension after time semantics and use case are verified |
| Generation, outages, prices | API-03–06 and API-08 deferred until corresponding features are designed |

No database, account authentication, real utility telemetry, or operational alerting is required for MVP. The profile in the mockup is illustrative. Do not present this portfolio demonstration as an operational decision-making system.

## 2. Technology stack

| Technology | Responsibility |
|---|---|
| React + TypeScript | UI composition, typed domain contracts, reusable components |
| Vite | Local development and production bundle |
| CSS | Design tokens, responsive layouts, component styles |
| React Router | Client-side routing and shared URL filters |
| Recharts | Time series, variance and regional charts |
| TanStack Query | Server-state caching, request deduplication and refresh |
| Netlify Functions (Node.js/TypeScript) | Secure upstream authentication, retrieval and normalization |
| Vitest | Unit and integration tests |
| React Testing Library | User-oriented component tests |
| ESLint + TypeScript compiler | Lint and static type checks |
| Git / GitHub | Version control and review |
| Netlify | Static hosting and serverless deployment |

Use mutually compatible stable package versions when scaffolding; commit the lockfile and pin a supported Node runtime. No exact versions are assumed here. CSS and native React state are preferred over introducing a large UI framework or global state library. A timezone-aware library (proposed: Luxon) may be used after provider time conventions are verified; do not implement timezone offset rules manually.

## 3. System architecture

```mermaid
flowchart TD
  U[Browser / React UI] --> Q[TanStack Query]
  Q -->|Same-origin GET /api/demand| F[Netlify Function]
  F --> V[Validate and bound request]
  V --> C[Server cache / in-flight deduplication]
  C --> A[ERCOT client / token manager]
  A --> E1[API-01 Actual load]
  A --> E2[API-02 Forecast]
  E1 --> N[Decode / validate / normalize]
  E2 --> N
  N --> J[Select forecast vintage / join intervals]
  J --> F
  F -->|Typed response + provenance| Q
  Q --> S[Pure selectors / derived metrics]
  S --> U
  S --> X[Browser CSV export]
```

Browser requests never include ERCOT credentials. The function retrieves bounded source data, validates its schema, normalizes timestamps, selects eligible forecast records and returns a compact joined dataset. React derives view-specific metrics through pure functions. Use one canonical demand query across pages rather than separate upstream calls for each KPI or chart.

Optional future EIA adapter remains isolated from the ERCOT source. It must not silently substitute EIA system data for missing weather-zone data.

## 4. Proposed repository structure

```text
gridsight/
├── docs/
│   ├── API-DATA-DICTIONARY.md
│   ├── DATA-MAPPING.md
│   └── ARCHITECTURE.md
├── public/
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   ├── router.tsx
│   │   └── queryClient.ts
│   ├── pages/
│   │   ├── ExecutiveOverview.tsx
│   │   ├── DemandAnalytics.tsx
│   │   ├── RegionalPerformance.tsx
│   │   └── Reports.tsx
│   ├── components/
│   │   ├── layout/          # AppShell, Sidebar, PageHeader
│   │   ├── ui/              # Button, Select, Card, Dialog, Status
│   │   ├── charts/          # DemandTrendChart, VarianceChart, ZoneDemandChart
│   │   └── tables/          # DataTable, Pagination, SortHeader
│   ├── features/
│   │   ├── demand/          # query hook, filters, selectors, KPI composition
│   │   ├── regional/        # regional table and detail drawer
│   │   └── reports/         # report configuration, preview, CSV builder
│   ├── services/           # browser API client; no provider credentials
│   ├── styles/             # tokens.css, global.css, layout.css
│   ├── utils/              # presentation formatting and download helpers
│   └── main.tsx
├── shared/
│   ├── types/              # browser-safe domain and API contracts
│   ├── demand/             # pure metrics, zone configuration
│   └── validation/         # shared contract validation where appropriate
├── server/
│   ├── clients/            # ERCOT HTTP client, token manager
│   ├── adapters/           # actual and forecast normalization
│   ├── demand/             # fetch, forecast selection, join orchestration
│   ├── cache/              # bounded TTL cache and in-flight deduplication
│   └── config/             # environment validation and query bounds
├── netlify/functions/
│   └── demand.ts           # thin HTTP handler
├── tests/
│   ├── fixtures/           # sanitized upstream responses and synthetic edge cases
│   ├── unit/
│   ├── integration/
│   └── setup.ts
├── .env.example
├── .gitignore
├── netlify.toml
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

Use feature folders only where they contain meaningful logic. Keep server modules outside the browser import graph. Shared modules must not read secrets or import server code. Colocate component tests if convenient; the tree is a proposed convention, not a requirement to create empty folders. Existing documentation should be preserved when initializing Vite.

## 5. Routing, layout and UI composition

| Route | Page |
|---|---|
| `/` | Redirect to `/overview`, retaining valid filter parameters |
| `/overview` | Executive Overview |
| `/demand` | Demand Analytics |
| `/regional` | Regional Performance, optional drawer selection |
| `/reports` | Reports |
| Unmatched | Accessible not-found page with navigation back |

Shared AppShell contains sidebar, main landmark, skip link, page header and data-mode indicator. Regional drawer can use a `detail` query parameter on `/regional`; opening it does not trigger an independent upstream fetch. Preserve filters during navigation where meaningful. On close, return focus to the row that opened the drawer. Reports can initialize from shared dates but maintain independent multi-zone selection.

### Component responsibilities

- `DemandKpiCard`: formatted metric, unit, comparison and timestamp; no fetching.
- `DemandTrendChart`: actual solid line, forecast dashed line, gaps for null values, accessible summary and data table alternative.
- `DemandVarianceChart`: signed percentages, zero baseline, non-color-only direction.
- `ZoneDemandChart`: eight weather zones, actual bars and forecast markers at a shared interval.
- `DataTable`: semantic table, numeric/timestamp sorting, pagination, empty state and accessible sort indicators.
- `DemandFilters`: date range, weather zone, reset; hourly granularity only in MVP.
- `RegionalDetailDrawer`: selected zone metrics and trend, modal focus management, Escape and focus restoration.
- `ReportConfiguration`, `ReportPreview`: validated export selection, counts, excluded-row disclosure, download feedback.
- `DataSourceStatus`: provider, actual reporting time, forecast publication, stale/sample/partial state.

Keep view components mostly presentational. Feature hooks and selectors orchestrate data. Design tokens cover color, type, spacing, border, focus, elevation and breakpoints; derive them from Figma, not arbitrary pixel values. Tablet and mobile use the same contracts, not separate data fetching.

## 6. State management

| State | Owner |
|---|---|
| Retrieved demand and request lifecycle | TanStack Query |
| Date range and selected scope | URL search parameters |
| Drawer selection | Regional route parameter or query parameter |
| Chart visibility, sort, pagination, search | Local component state |
| Report configuration and export state | Reports feature state |
| Sidebar collapse | Local app state; optional non-sensitive preference persistence |
| Derived metrics | Pure selectors, not duplicated mutable state |

Proposed URL example: `/demand?start=2026-11-27&end=2026-11-27&zone=all`. Dates are Central Time calendar dates; validate and normalize them. Default to today's CT date, all zones and hourly granularity; no automatic switch to yesterday if today has no actual records. Offer a clear action to select the latest available date instead. Reset filters and pagination deterministically. All-zone and individual-zone views reuse the same underlying query.

## 7. Domain contracts (proposed TypeScript)

```ts
export type Zone =
  | 'coast' | 'east' | 'farWest' | 'north'
  | 'northCentral' | 'southCentral' | 'southern' | 'west';
export type Scope = 'system' | Zone;
export type Quality = 'complete' | 'partial' | 'missing' | 'conflict';
export type DataMode = 'api' | 'sample';
export type ZoneValues = Record<Zone, number | null>;

export interface ActualLoad {
  intervalEndUtc: string;
  date: string;
  hourEnding: string;
  dstFlag: boolean;
  demandMw: number | null;
  zones: ZoneValues;
}

export interface ForecastLoad extends ActualLoad {
  publishedAtUtc: string;
  model: string;
  inUse: boolean;
}

export interface HourlyDemandReading {
  intervalEndUtc: string;
  scope: Scope;
  actualMw: number | null;
  forecastMw: number | null;
  forecastPublishedAtUtc: string | null;
  forecastModel: string | null;
  actualSource: 'ERCOT' | 'EIA' | null;
  forecastSource: 'ERCOT' | null;
  quality: Quality;
  mode: DataMode;
}

export interface DemandRequest {
  start: string; // inclusive Central calendar date
  end: string;   // inclusive Central calendar date
}

export interface DemandResponse {
  schemaVersion: 1;
  mode: DataMode;
  requestedRange: DemandRequest;
  readings: HourlyDemandReading[];
  comparisonReadings: HourlyDemandReading[];
  meta: {
    fetchedAtUtc: string;
    latestActualIntervalEndUtc: string | null;
    forecastPolicyId: string;
    retrievalComplete: boolean;
    actualRetrievalComplete: boolean;
    forecastRetrievalComplete: boolean;
    warnings: string[];
  };
}
```

`ForecastLoad` uses `demandMw` for forecast quantity and adds vintage information; it is not an actual reading despite shared shape. Prefer a shared base interval type when implementing if that makes semantics clearer. `comparisonReadings` contains the prior comparable local-day windows, separate from the selected range. Include expected intervals/scopes even when values are missing, but never synthesize numeric values. Retrieval completeness means all required upstream requests/pages succeeded; it does not guarantee every expected hour has data. Quality is app-derived, not an official ERCOT quality rating. Production timestamps and source flags require validation before these contracts are finalized.

## 8. Server API and provider integration

### Internal endpoint

`GET /api/demand?start=YYYY-MM-DD&end=YYYY-MM-DD`

Return all eight weather zones plus the reported system total as normalized rows for the selected and comparison periods. Proposed initial range limit: seven consecutive local calendar days, including the additional bounded comparison dates retrieved internally. Restrict historical dates to a verified supported window; never accept arbitrary upstream URLs, unbounded dates or client-provided provider query strings. Reject invalid ranges before making upstream calls. UI must expose the same limits.

| Result | Contract |
|---|---|
| 200 | Valid response envelope; explicit warnings and completeness flags for recoverable partial data |
| 400 | Invalid date, unsupported range or request parameter |
| 405 | Unsupported HTTP method |
| 429 | Application throttling; honor retry guidance |
| 502 / 503 / 504 | Upstream error, unavailable configuration or deadline exceeded; sanitized message |

Error JSON: `{ "code": "UPSTREAM_UNAVAILABLE", "message": "Demand data is temporarily unavailable.", "retryable": true }`. Never return raw upstream responses containing credentials, token errors or stack traces.

### ERCOT authentication

Use server-side credentials for the tested ERCOT token flow. The Postman procedure obtained an `id_token` and used it as Bearer with `Ocp-Apim-Subscription-Key`; reproduce the verified flow initially, then confirm production authentication requirements against the provider documentation. Cache the token only server-side until its expiry minus a safety margin. Do not assume a fixed token lifetime or treat a decoded expiry as proof of validity. Deduplicate concurrent token requests in a warm instance. On 401, invalidate token and retry authentication/request once; do not loop. On 403, surface configuration/permission failure without repeated attempts.

### Provider retrieval and normalization

1. Validate query bounds; derive target and comparison local dates.
2. Fetch API-01 actual and API-02 forecast using bounded, provider-supported date/publication filters. Fetch all matching pages; do not use the default first ten records.
3. Decode positional ERCOT rows using metadata names and cardinality; validate row lengths, required columns, date formats and finite numbers. Map `northC`/`southC` to `northCentral`/`southCentral`, and `total`/`systemTotal` to common demand field.
4. Normalize target interval-end times to UTC, retaining original date/hour/flag for diagnostics. Resolve unpadded hours, 24:00 rollover and repeated/missing DST intervals only under verified source conventions.
5. Select eligible `inUseFlag === true` forecasts according to the approved vintage policy. Do not hardcode model X. Preserve publication timestamp and model. Flag unresolved conflicting duplicates.
6. Join by canonical UTC interval plus scope. Use provider-reported system totals, not rounded zone sums. Produce partial/missing/conflict rows rather than fabricated zeroes.
7. Return normalized response and freshness/completeness metadata. Failed pages must not look like a complete period.

Actual and forecast requests may run concurrently with bounded concurrency and a shared deadline. Core ERCOT filters and historical forecast access are verified for November 27. Maximum page size, multi-page retrieval, future coverage and production time conversion remain to be tested.

### Forecast policy

Use the historical policy `prior-day-latest-complete-v1` as the implementation baseline, and a separate latest-eligible policy for future-only forecasts. Preserve policy ID in responses, cache keys and fixtures. Call the metric “Forecast demand,” not official day-ahead accuracy.

### Validated historical comparison — November 27, 2026

Postman request parameters (both GET, existing ERCOT authentication):

| Parameter | API-01 | API-02 |
|---|---|---|
| `operatingDayFrom` / `operatingDayTo` | `2026-11-27` / `2026-11-27` | — |
| `deliveryDateFrom` / `deliveryDateTo` | — | `2026-11-27` / `2026-11-27` |
| `postedDatetimeFrom` / `postedDatetimeTo` | — | `2026-11-26T00:00:00` / `2026-11-26T23:59:59` |
| `inUseFlag` | — | `true` |
| `size` | `100` | `1000` |
| `page` | `1` | `1` |

API-01 returned 24 records; API-02 returned 576 records, grouped into 24 publications with 24 unique target hours each. Both returned one page. Request `size` is distinct from response `_meta.pageSize`; `pageSize` as a request parameter returned HTTP 400. The latest prior-day publication was `2026-11-26T23:30:00`, model `X`, all in-use flags true and DST flags false. The 24 target hours matched the actual data after numeric hour normalization. The proposed historical policy `prior-day-latest-complete-v1` selects the latest eligible complete prior-day publication before local midnight, with one unambiguous in-use record per target interval; if no complete vintage exists, report missing/incomplete coverage rather than mixing vintages. Do not hardcode the model or publication time. This is a project comparison policy, not a claim of an official ERCOT day-ahead product. Future-only forecasts use a separate latest-eligible policy.

| Regression metric | Expected value |
|---|---:|
| Matched system intervals | 24 |
| Actual peak (HE 08) | 55,933.82 MW |
| Forecast peak (HE 08) | 55,348.05 MW |
| Mean absolute error (MAE) | 461.25 MW |
| Mean absolute percentage error (MAPE) | 0.8965% |
| Mean signed error (actual minus forecast) | 37.07 MW |

MAE = mean of absolute actual-minus-forecast differences; MAPE = mean of absolute differences divided by actual demand, multiplied by 100, excluding invalid or zero actuals and disclosing valid count. Signed variance percent uses forecast as denominator, not actual. Metrics use unrounded source values; display rounding only. The sample validates a normal 24-hour day, not DST transition behavior, multi-page retrieval, seven-day future completeness or production limits. Preserve operating date + numeric hour ending + DST flag for source identity; HE 24 is the following midnight in canonical time. Verify provider timezone/flag semantics before production UTC conversion.

### Optional EIA integration

If a system-history feature is approved, add an isolated server endpoint and client for API-07. Request `frequency=hourly`, `data[0]=value`, `facets[respondent][]=ERCO`, `facets[type][]=D`, bounded start/end and length/offset. Parse numeric strings safely and validate MWh units. Convert one-hour energy to average MW only when interval duration is established. Verify EIA period timezone/hour-ending conventions; no regional substitution or cross-source splicing without a defined policy. Keep API-03–06 and API-08 out of initial network traffic.

## 9. Metrics and data quality

Selectors operate on validated joined readings, sorted chronologically. Follow `DATA-MAPPING.md` for exact formulas and UI mapping.

| Metric | Rule |
|---|---|
| Current demand | Latest valid completed hourly actual in selected range |
| Forecast at snapshot | Same interval and scope; no fallback to different hour |
| Peak | Maximum valid actual, earliest tie; peak so far for today |
| Variance MW | Actual minus forecast |
| Variance % | `(actual - forecast) / forecast * 100` if finite and forecast > 0 |
| Prior-day change | Comparable same local hour; handle DST ambiguity explicitly |
| Peak change | Compare equivalent elapsed local-day coverage; unavailable if incomplete |
| Regional summary | Common valid snapshot for compared zones; no partial sum masquerading as total |
| Deviations | Proposed absolute variance >= 4%; rank by absolute percent, then absolute MW; top two plus total count |

Use reported system total for all-zone KPI; selected subsets sum their matching zones only if complete. System peak is not the sum of individual zone peaks. Round MW to zero decimals and percentages to one decimal in UI only; preserve precision in calculations. Use null for missing or invalid values and distinguish incomplete range coverage from missing individual readings. Do not call hourly data instantaneous.

## 10. Caching, refresh and resilience

| Layer | Proposed behavior |
|---|---|
| Query key | `['demand', schemaVersion, mode, start, end, forecastPolicyId]`; normalized date range |
| Browser current range | `staleTime` 5 minutes; poll every 15 minutes while visible |
| Browser historical range | `staleTime` 1 hour; no background polling; manual refresh |
| Server current range | Bounded in-memory TTL cache, initially 5 minutes |
| Server historical range | Initially 1 hour; allow provider revisions |
| Token | Cache until verified expiry minus safety margin |

These are proposed starting values, not verified provider update intervals or deployment guarantees. Netlify function instances are ephemeral and memory cache/deduplication is per instance, not global or durable. Do not claim global throttling or shared caching from module memory. If public traffic requires stronger coordination, add a managed cache/rate limiter or deploy platform controls as a separate decision. Cache only sanitized data and never share sample mode entries with API mode entries.

Set explicit upstream timeout and total request deadline below verified deployment limits. Bound pagination/concurrency, use limited exponential backoff with jitter for retryable failures, honor Retry-After, and avoid multiplying retries across server and browser. Do not retry validation errors. For initial fetch errors show retry; for a same-query refresh failure retain last successful dataset with a visible stale indicator and source timestamp. Never show previous filter data as if it belongs to new filters. No silent sample fallback: sample data is an explicit mode with clear banners and CSV flag.

Distinguish fetch time, latest actual interval and forecast publication. A current-day request with no reported actuals is an empty state, not zero demand. The freshness threshold should be set after observing actual publication latency; no unsupported “live” claim.

## 11. Reports and CSV

Generate CSV in browser from the validated selected dataset, not the paginated table or four-row preview. No additional backend or database is required. Report configuration: demand readings, selected zones, date range and hourly granularity. Preview counts must equal valid export row counts.

```csv
weather_zone,timestamp_ct,timestamp_utc,actual_mw,forecast_mw,variance_pct,sample_data,actual_source,forecast_source,forecast_published_at_utc,forecast_model
```

One row per valid selected zone-hour, no system row by default. Valid rows require complete unambiguous paired data and positive forecast; disclose excluded count and reasons. Block export on failed pagination/incomplete retrieval or zero valid rows. Order by ascending timestamp then stable zone key. Use UTF-8, proper quoting, numeric precision and CT offset plus UTC timestamp. Escape spreadsheet formula-like text while preserving valid signed numeric values. Create Blob/object URL, trigger download from user action and revoke URL. Keep report settings on failure and support retry.

## 12. Security and configuration

Proposed `.env.example` (names only; no real values):

```dotenv
ERCOT_USERNAME=
ERCOT_PASSWORD=
ERCOT_SUBSCRIPTION_KEY=
ERCOT_CLIENT_ID=
EIA_API_KEY=
```

Only the ERCOT values needed for MVP are required at runtime; EIA is optional. Keep token endpoint, scope and other non-secret provider settings in server configuration, using the previously tested Postman values. Do not put secrets in `VITE_*` variables, browser storage, client code, fixtures, logs, screenshots or Git. Ignore `.env`, `.env.*` except `.env.example`, local Netlify state, node_modules, build output and test coverage. Use Netlify function-scoped runtime environment variables and separate deploy contexts where supported. Verify production build output contains no secrets. Rotate credentials if accidentally exposed and remove them from history.

Use fixed allowlisted upstream endpoints, HTTPS, runtime response validation, bounded inputs, sanitized logging and least privilege. Same-origin API routing is not authentication or abuse prevention. Public endpoints need request bounds, deployment budget/usage controls and a verified throttling strategy before publication. Do not expose arbitrary proxy or token endpoints. Review provider usage terms and redistribution rules before hosting. Use appropriate security headers and a content security policy tested against charts and application assets; avoid rendering untrusted HTML.

## 13. Accessibility and responsive behavior

Target WCAG 2.2 AA; conformance is a testing goal, not a current claim. Use landmarks, headings, skip link, visible keyboard focus, labeled form controls, accessible errors/status, semantic tables and proper modal dialog behavior. Provide keyboard access to all interactive chart information via accessible summaries/tables, not hover-only tooltips. Ensure contrast and use text/shape in addition to color for above/below forecast. Respect reduced motion. Preserve focus after loading and avoid announcing every polling update; announce meaningful user-triggered status changes.

Desktop and tablet follow supplied Figma frames. Mobile layout is a proposed responsive extension and needs review. Collapse navigation with accessible names, stack KPI cards, allow usable table scrolling, and verify drawer sizing and focus at narrow widths. Test zoom, keyboard navigation, screen reader basics and real browser behavior.

## 14. Testing strategy

| Test area | Required cases |
|---|---|
| ERCOT adapter | Actual/forecast differing names and order, malformed metadata, invalid/missing numeric values, unknown fields |
| Time | Unpadded hour, 24:00, CT/UTC conversion, spring 23-hour and fall 25-hour day, repeated interval identity |
| Forecast selection | In-use model changes, ineligible future publication, competing vintages, conflicting duplicates, missing selected model |
| Joining | Exact interval and scope, unmatched rows, no false zeros, deterministic sorting |
| Metrics | Zero forecast, negative variance, null values, tie peaks, prior-day comparison, regional completeness |
| Retrieval | Multiple pages, bounded query, failed page, timeout, retry policy, token expiry, 401 and 429 |
| UI | Loading/error/empty/stale states, filter reset, chart toggles, sorting, pagination, drawer keyboard/focus |
| Reports | Complete selected export, excluded counts, formula injection, correct CT/UTC, sample flag, no preview-only export |
| Security | Invalid date/range rejected before upstream, no secret leakage, no arbitrary upstream URL |
| Browser | Chrome, Safari, Firefox, desktop/tablet/mobile, keyboard and automated accessibility checks |

Use sanitized actual Postman examples for schema tests. Use the validated November 27 actual and forecast responses as sanitized regression fixtures, including the selected publication and expected metrics above. Add clearly labeled synthetic fixtures for DST, missing values and conflicts. Never commit credentials. Mock upstream HTTP in integration tests; keep real API smoke tests opt-in with local credentials and narrow dates. Suggested scripts: `dev`, `build`, `preview`, `lint`, `typecheck`, `test`, `test:watch`. CI runs install from lockfile, lint, typecheck, tests and build before deployment. Add browser end-to-end automation later if useful.

## 15. Development and deployment workflow

1. Historical comparison and revised design review complete. Carry remaining time semantics, DST and production constraints into implementation tests.
2. Initialize Vite React + TypeScript in the existing repository without overwriting docs. Add selected dependencies, scripts and lint/test configuration; commit lockfile.
3. Establish design tokens, AppShell, routes and shared accessible components.
4. Implement domain types, fixture mode, selectors and tests. Build Executive Overview first, then Demand Analytics, Regional Performance/drawer and Reports using fixtures.
5. Implement server-only ERCOT token client, query validation, paginated retrieval, normalization and internal endpoint. Integrate TanStack Query and real-data states.
6. Verify CSV, responsive layouts, accessibility, cross-browser behavior, error handling and security; update documentation.
7. Publish GitHub repository, configure Netlify build/runtime variables, test preview deploy, then production. Add portfolio project card and case study.

Proposed `netlify.toml` (validate against chosen platform/runtime before deployment):

```toml
[build]
  command = "npm run build"
  publish = "dist"
  functions = "netlify/functions"

[[redirects]]
  from = "/api/demand"
  to = "/.netlify/functions/demand"
  status = 200

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

API routing must precede SPA fallback. Use Netlify CLI local development to exercise functions and same-origin routes; Vite alone does not execute Netlify functions. Confirm chosen Netlify plan/runtime supports dependencies, function deadlines, payload size, rate controls and expected usage; exact quotas/costs are not established by this document. A warm-instance memory cache is not a production availability guarantee.

## 16. Decision log and release gates

| Decision | Status |
|---|---|
| React/TS/Vite/CSS/Router/Recharts/Query/Netlify stack | Accepted planning baseline in conversation; package versions pending |
| No database or user authentication for MVP | Accepted planning baseline |
| Demand-focused MVP, other API features deferred | Current implementation baseline from revised designs |
| Eight weather zones replacing four mock zones | Revised designs reviewed; eight zones are implementation baseline |
| Forecast cutoff and official day-ahead terminology | Prior-day latest complete policy tested on one day; official day-ahead terminology not assumed |
| ERCOT timestamps and DSTFlag interpretation | Normal-day source-key join verified; DST and canonical UTC conversion remain open |
| EIA history | Optional; verify time semantics and feature scope before integration |
| Seven-day query limit, cache TTLs, 15-minute polling, deviation threshold | Proposed engineering defaults; verify provider/platform constraints and approve |
| Settings, profile behavior and mobile design | Open; no full design supplied |
| Public rate limiting, provider terms, deployment usage limits | Open; validate before production |

### Release acceptance checklist

- [x] Figma terminology and zone count reconciled.
- [ ] Settings/profile behavior resolved for release.
- [x] Core filters, single-page pagination and historical matched retrieval verified.
- [ ] Multi-page retrieval, future coverage and production query limits verified.
- [ ] Timestamp and forecast publication policies documented and tested.
- [ ] MVP routes and responsive screens implemented; no broken navigation.
- [ ] Source, quality, stale and sample states accurate; no synthetic readings represented as real.
- [ ] CSV exports correct complete selected records with provenance.
- [ ] Unit/integration/component tests, lint, typecheck and production build pass.
- [ ] Accessibility and browser checks completed and documented.
- [ ] Secrets protected; provider terms and deployment constraints verified.
- [ ] README, deployment and portfolio integration complete.

## 17. Documentation and source boundaries

This architecture is based on the eight user-provided response samples, the November 28 supplied Figma frames and the two companion Markdown files. The design mapping is authoritative for current screen scope; the API dictionary documents deferred datasets as well as current scope. No new live API calls, package compatibility tests, deployment tests or code implementation were performed while writing this architecture. Proposed implementation contracts, package choices and operational limits are design decisions, not evidence of working production infrastructure.

Recommended location: `docs/ARCHITECTURE.md`.
