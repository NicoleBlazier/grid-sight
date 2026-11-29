# Design system

Warm neutral workspace (#F6F5F0), near-white cards (#FFFEFB), purple primary (#7046B8), dark text (#292333), muted text (#716876). Inter for interface text, Roboto Mono for numerical presentation. Shared CSS tokens, cards, buttons, fields, badges, tables and charts.

Desktop uses expanded/collapsed sidebar; tablet uses compact navigation and two-column KPI layout. Below 640 CSS pixels, navigation becomes an inline disclosure menu, filters and KPIs stack, tables scroll internally and regional drawer uses full width. Settings stack on mobile. Touch targets and focus visibility remain part of QA.

Demand chart uses padded data-aware range, stable across legend toggles; forecast dashed, actual solid. Variance bars retain zero baseline. Regional comparison uses a zero-based shared scale with forecast markers and expandable exact values. KPI/demand tables use whole MW; report previews/details use two decimals; variance uses one decimal and unsigned rounded zero. Presentation rounding does not change CSV precision.

Workspace preferences are browser-local; no user authentication. The demo workspace link opens Settings. Drawer header is sticky and retrieval metadata is displayed.
