# GridSight

A responsive electricity-demand analytics dashboard for exploring ERCOT actual demand, forecasts, regional performance and EIA historical demand. Built as a front-end engineering and UX/UI portfolio project; not intended for operational decisions.

## Features

- Executive Overview: demand KPIs, actual-versus-forecast chart, weather-zone comparisons and deviations.
- Demand Analytics: hourly/daily readings, date ranges, forecasts, variance, filtering and sortable tables.
- Regional Performance: eight ERCOT weather zones, search and a detailed drill-down drawer.
- Reports: configurable preview and full-selection CSV export, including source and freshness metadata.
- Settings: browser-local workspace preferences; no account or database required.

## Stack

React 19, TypeScript, Vite, React Router, TanStack Query, Recharts, Lucide, CSS design tokens and Netlify Functions. Inter and Roboto Mono typography.

## Local development

Use Node 22.12+ in the 22.x series or Node 24.x. Install dependencies with `npm ci`. Copy `.env.example` to `.env` and populate the four server-only variables with your own ERCOT and EIA credentials. Never commit that file.

```sh
npm ci
cp .env.example .env # only if .env does not already exist
npx netlify dev
```

Open http://localhost:8888. Do not run a second Vite server. The health endpoint at `/.netlify/functions/health` checks configuration presence, not upstream connectivity.

## Verification

```sh
npm run build
npm run lint
node --experimental-strip-types --test tests/*.test.mjs
npm audit --omit=dev
```

Local results reported November 29, 2026: 15/15 automated tests passed; build and lint passed; zero known production dependency vulnerabilities at audit time. All five pages passed axe DevTools scans, and cross-browser and functional testing were reported complete. Settings scored 96 performance and 100 accessibility in a mobile Lighthouse production-preview audit. These are local results, not certification or deployed-site measurements.

## Documentation

- [Architecture and implementation](docs/ARCHITECTURE.md)
- [API data dictionary](docs/API-DATA-DICTIONARY.md) and [data mapping](docs/DATA-MAPPING.md) (historical design references)
- [API integration](docs/API-INTEGRATION.md)
- [Data reliability](docs/DATA-RELIABILITY.md)
- [Design system](docs/DESIGN-SYSTEM.md)
- [Accessibility](docs/ACCESSIBILITY.md)
- [Performance](docs/PERFORMANCE.md)
- [Testing](docs/TESTING.md)
- [Security](docs/SECURITY.md)
- [Deployment](docs/DEPLOYMENT.md)

## Known limitations

ERCOT transition-day exact timestamps remain deliberately blank in exports pending verified mapping. In-memory caching and rate limiting are instance-local, not global quota enforcement. EIA is system-only. Data availability depends on the upstream providers. Production routing, deployed API protection and final live-page performance audits remain release checks. No authentication or operational alerts are implemented.
