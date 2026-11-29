# Performance

Route-level dynamic imports replaced eager page imports; shared application shell and query client remain mounted. Latin-only Inter and Roboto Mono subsets reduce font assets, with fallbacks for other characters. Mobile grid rows were stabilized to avoid navigation stretching during lazy-route loading. Vite configuration remains unchanged.

Local measurements (November 29, 2026): main minified JS bundle decreased from 820.75 KB to 301.87 KB (63.2%); gzip from 244.88 KB to 95.81 KB. Shared chart chunk 433.55 KB (124.62 KB gzip); no 500 KB warning. This is main-chunk reduction, not total route-download reduction.

Settings mobile Lighthouse: development 56, production preview 81, after layout fix 96. Final accessibility 100, best practices 96, SEO 91. Conditions differed between development and preview; do not attribute all gains solely to code. Prior preview CLS 0.293, LCP 2.4s and TBT 0ms; updated CLS not recorded. Retest live-data routes after deployment, including cold cache and mobile.
