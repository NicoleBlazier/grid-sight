# Architecture

The current application is a React/TypeScript SPA using React Router and a shared TanStack Query client. Individual routes are lazy-loaded with a loading fallback; the application shell stays mounted. The application is a demand-focused portfolio demo, not an operational utility system.

## Layers

- `src/components/layout`: shell, navigation and page header.
- `src/components/ui`, `interactive`, `charts`: reusable presentation, controls and accessible chart inspection.
- `src/pages`: Executive Overview, Demand Analytics, Regional Performance, Reports and Settings.
- `src/data/live`: API client, normalization, types, metrics, range aggregation, report generation and time coverage.
- `src/hooks`: single-day and range query orchestration.
- `src/styles`: design tokens and shared/page-specific styles, including mobile layout.
- `netlify/functions`: public application endpoints; `netlify/lib`: authentication, upstream requests, response cache and rate limits.
- `tests`: automated policy and formatting regression tests.

## Data flow

Browser filters → query hooks → same-origin Netlify Functions → ERCOT/EIA → validated normalized readings → metrics/charts/tables/CSV. Credentials never need to enter the browser. Missing readings remain null. Workspace preferences persist locally and apply on page entry/reset; URL filters take precedence where supported. Settings source preference applies to Reports; sidebar default applies on reload.

The original design architecture is retained in [historical reference](reference/ARCHITECTURE-BASELINE.md). Its deferred Settings, optional EIA and earlier timestamp assumptions are superseded by the current implementation notes. See [reliability](DATA-RELIABILITY.md) and [deployment](DEPLOYMENT.md) for remaining risks.
