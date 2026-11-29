> Historical design/API reference (Nov 28, 2026). Current implementation and limitations are documented in [API integration](API-INTEGRATION.md) and [Data reliability](DATA-RELIABILITY.md). Earlier pending items may have been superseded.

# GridSight — Dashboard Data Mapping

**Version:** 1.1 — design-to-data specification\
**Date:** November 28, 2026\
**Companion document:** [API-DATA-DICTIONARY.md](API-DATA-DICTIONARY.md)\
**Status:** Revised designs reviewed; historical comparison validated; production time semantics and implementation pending.

## 1. Scope and source of truth

This document maps the actual supplied Figma designs (November 28) to the eight Postman response samples. The current designs supersede the earlier proposal for separate generation, outage and price pages. The supplied designs are a demand-analysis workspace, not a full energy-market dashboard.

| Screen               | Design received          | Primary data                                       |
| -------------------- | ------------------------ | -------------------------------------------------- |
| Executive Overview   | Desktop and tablet       | API-01, API-02                                     |
| Demand Analytics     | Desktop                  | API-01, API-02; API-07 for optional system history |
| Regional Performance | Desktop and tablet       | API-01, API-02                                     |
| Regional Detail      | Desktop drawer           | API-01, API-02                                     |
| Reports              | Desktop                  | API-01, API-02                                     |
| Settings             | Sidebar destination only | No design supplied; requirements deferred          |

Tablet layouts reuse the desktop data contract; only layout and presentation change. All example readings, dates, usernames and counts in the designs are illustrative, not production defaults.

## 2. API usage and implementation scope

| ID     | Dataset                                                 | Role in supplied designs                                                      |
| ------ | ------------------------------------------------------- | ----------------------------------------------------------------------------- |
| API-01 | ERCOT actual load by weather zone                       | Primary source of hourly actual demand, system and regional                   |
| API-02 | ERCOT seven-day load forecast by model and weather zone | Primary source of matched hourly forecast, subject to forecast-vintage policy |
| API-03 | ERCOT fuel mix and monthly capacity                     | Validated sample; no component currently requires it                          |
| API-04 | ERCOT resource outage capacity                          | Validated sample; no component currently requires it                          |
| API-05 | ERCOT real-time settlement prices                       | Validated sample; no component currently requires it                          |
| API-06 | ERCOT day-ahead settlement prices                       | Validated sample; no component currently requires it                          |
| API-07 | EIA historical actual demand                            | Optional ERCOT-wide historical series; not a regional source                  |
| API-08 | EIA historical net generation by fuel                   | Validated sample; no component currently requires it                          |

**Proposed MVP:** integrate API-01 and API-02 first. Add API-07 when a historical system-demand use case is defined. Do not fetch the four unused ERCOT datasets or EIA generation on every page merely because their connections have been tested. No additional endpoint is required for the validated historical demand comparison. Seven-day future coverage remains to be tested.

## 3. Design reconciliation (reviewed November 28)

### 3.1 Weather zones versus four forecast zones

The original mockups displayed North, South, West and Houston; revised mockups use the eight weather zones. API-01 and API-02 instead expose eight ERCOT weather zones. They do not provide a Houston field or a verified crosswalk to the four zones displayed. Do not rename Coast to Houston, Southern to South, or combine weather zones into a four-zone model without a documented mapping.

| UI label (recommended) | API-01 field | API-02 field   | Normalized zone key |
| ---------------------- | ------------ | -------------- | ------------------- |
| Coast                  | `coast`      | `coast`        | `coast`             |
| East                   | `east`       | `east`         | `east`              |
| Far West               | `farWest`    | `farWest`      | `farWest`           |
| North                  | `north`      | `north`        | `north`             |
| North Central          | `northC`     | `northCentral` | `northCentral`      |
| Southern               | `southern`   | `southern`     | `southern`          |
| South Central          | `southC`     | `southCentral` | `southCentral`      |
| West                   | `west`       | `west`         | `west`              |

Reviewed design change: replace “Forecast zone” with “Weather zone,” show all eight in filters, regional chart, table, drawer and exports; derive counts dynamically. Use API-01 `total` and API-02 `systemTotal` for all-zone system totals. For a selected subset, sum matching zones once only, and mark incomplete if any required zone is missing. Do not confuse outage or price zones with weather zones.

### 3.2 Forecast type

Mockups label the forecast “day-ahead.” API-02 is a seven-day load forecast with `postedDatetime`, target `deliveryDate`/`hourEnding`, `model` and `inUseFlag`. The sample proves the schema, not that a particular vintage is the official day-ahead forecast.

Selected implementation baseline (validated for one day): for historical comparisons choose the latest eligible publication before midnight at the end of the prior Central Time day, with `inUseFlag === true` for the target interval. Use one consistent cutoff for every target day and disclose it. Do not use a publication made after the target interval or silently substitute a newer model. Historical vintages and a unique selected model were retrieved for November 27; see section 11. Because the formal product definition is not verified, label the UI “Forecast demand” and disclose the publication timestamp; do not claim official day-ahead accuracy. For a future-only forecast view, latest eligible publication is a separate policy, not interchangeable with the historical comparison. EIA API-07 was tested with type D only; DF is not validated as a substitute and would be system-wide only.

### 3.3 Time, freshness and data mode

Replace “instantaneous” in Regional Performance with “latest reported hourly demand.” API-01 is hourly and the supplied sample ends on the prior operating day (the first ten rows alone do not establish latest availability). Replace hardcoded CST with CT or the applicable CST/CDT abbreviation, including chart tooltips and CSV. Store timestamps in UTC after confirming source conventions; display in `America/Chicago`. Handle 24:00, unpadded hours, DST repeated/missing hours and original flags. Confirm EIA `period` timezone/hour-ending convention before using it in Central Time views or joining sources. Do not interpret a timezone-less string in the browser's local timezone by default.

Replace static “Sample EIA / ERCOT” source labels with actual provider names and reporting/publication timestamps. Keep “Sample data” banner and flag only for explicit fixture mode; for API data show public reported data, not live utility telemetry. Do not silently switch modes. Retain a portfolio/non-operational-use disclaimer.

## 4. Shared data contract and calculations

Decode ERCOT array rows using `fields[].name` and `cardinality`, validate types and row lengths, then normalize. Use raw precision until rendering. Suggested internal shape (not an approved final TypeScript interface):

```ts
type Zone =
  'coast' | 'east' | 'farWest' | 'north' | 'northCentral' | 'southCentral' | 'southern' | 'west'
type Scope = 'system' | Zone
type HourlyDemandReading = {
  intervalEndUtc: string
  scope: Scope
  actualMw: number | null
  forecastMw: number | null
  forecastPublishedAtUtc: string | null
  forecastModel: string | null
  actualSource: 'ERCOT' | 'EIA' | null
  forecastSource: 'ERCOT' | null
  quality: 'complete' | 'partial' | 'missing' | 'conflict'
  mode: 'api' | 'sample'
}
```

Keep original operating/delivery date, hour and DST flag in source records. Join by canonical target interval plus scope, never by array index or display label. Select forecast vintage before joining. Keep publication time separate from target time and fetch time. If EIA is used, convert hourly MWh to average MW by dividing by interval duration (one hour); never present it as instantaneous demand or substitute for missing regional values. Keep source provenance; do not silently splice historical series.

| Metric                       | Definition                                                                                                                                                                                |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Current demand               | Actual at latest valid completed hourly interval within selection; historical range uses latest interval in that range                                                                    |
| Forecast at snapshot         | Forecast at the same interval and scope as current actual; missing if no matching eligible forecast                                                                                       |
| Peak demand                  | Maximum valid actual hourly demand in selected range; for today, label peak so far                                                                                                        |
| Peak timestamp               | Interval end of max; earliest timestamp on ties (proposed)                                                                                                                                |
| Variance MW                  | Actual − forecast                                                                                                                                                                         |
| Variance %                   | `(actual − forecast) / forecast * 100`, only if both valid and forecast > 0                                                                                                               |
| Same-hour prior-day change % | `(current − previousDaySameLocalHour) / previousDaySameLocalHour * 100` if comparable and denominator > 0                                                                                 |
| Peak change %                | `(selectedPeak − priorComparablePeak) / priorComparablePeak * 100` with same elapsed local-day coverage for partial days                                                                  |
| Data quality                 | Application-derived: complete = required matched finite readings from valid unique records; partial = one side/required zone missing; missing = neither; conflict = unresolved duplicates |
| Updated time                 | Actual latest interval for reading freshness; forecast publication separately; fetch time explicitly labeled if displayed                                                                 |

Positive variance = above forecast, negative = below forecast, zero = on forecast. Missing/invalid denominators yield `null` and “Unavailable,” never 0%. System peak is max of system total per interval, not sum of independent regional peaks. Display MW with comma separators and zero decimals as in Figma; percentages signed to one decimal, with direction in words. Retain raw values for calculations and CSV. Rounded inputs may not reproduce rounded percentages exactly.

Example from Figma (illustrative only): actual 12,480 MW, forecast 12,200 MW → +280 MW, +2.3%. Real API-01 first sample: November 27, hour ending 01:00, total 50,627.75 MW → 50,628 MW displayed. No matching forecast from supplied sample; do not fabricate a variance.

## 5. Executive Overview

| Figma component               | Source / fields                              | Mapping and behavior                                                                                              |
| ----------------------------- | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Date range                    | API-01 `operatingDay`; API-02 `deliveryDate` | Filter target intervals in Central Time; Today default proposed; include comparison period                        |
| Forecast zone selector        | Shared zone mapping                          | All = system; individual = corresponding zone; rename Weather zone                                                |
| Reset filters                 | UI state                                     | Restore documented defaults; recompute all cards and chart                                                        |
| Data source and updated time  | API-01 interval; API-02 `postedDatetime`     | Dynamic source and freshness, CT label                                                                            |
| Current electricity demand    | API-01 `total` or zone                       | Latest completed valid hour; same local hour prior-day comparison                                                 |
| Forecast electricity demand   | API-02 `systemTotal` or zone                 | Selected forecast at actual snapshot interval; publication policy disclosed                                       |
| Peak electricity demand       | API-01 actual series                         | Max selected actual, timestamp, comparable prior-period peak change                                               |
| Demand variance               | Joined actual/forecast                       | Signed percent, signed MW difference and snapshot time                                                            |
| Electricity demand chart      | Joined API-01/02 hourly records              | Chronological actual solid / forecast dashed; independent visibility toggles; gaps for missing values             |
| Chart footer                  | Joined snapshot                              | Actual, forecast, signed variance and timestamp from same selected reading                                        |
| Demand by forecast zone       | Both APIs, eight zone fields                 | Actual bars, forecast markers, per-zone MW and variance % at one common snapshot; show missing markers explicitly |
| View forecast zones link      | UI navigation                                | Regional Performance, preserve date and applicable zone filter                                                    |
| Notable deviations            | Joined regional interval records             | Rank by absolute variance %, show signed MW/% and interval; threshold policy below                                |
| Investigate demand link       | UI navigation                                | Demand Analytics, carry date/zone and highlight relevant interval where feasible                                  |
| Source footer / sample banner | Provenance and mode                          | Dynamic, never represent illustrative data as live                                                                |

Proposed notable-deviation rule: absolute variance >= 4%, rank by absolute percent descending, then absolute MW descending, then earliest interval and stable zone order; display top two and count all qualifying entries. Threshold is a portfolio UI rule, not ERCOT operational alarm guidance. Exclude missing/zero forecasts. Empty state: “No deviations above threshold.” Approve or revise threshold before development.

## 6. Demand Analytics

| Figma component                    | Source / fields               | Mapping and behavior                                                                                       |
| ---------------------------------- | ----------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Date range / forecast zone / reset | Shared filters                | Same definition as Overview; reset also granularity                                                        |
| Granularity                        | UI + normalized hourly rows   | Hourly is supported; daily/other values not specified in design, defer or define aggregation before adding |
| Electricity demand chart           | API-01/02 joined rows         | Actual and forecast lines, common time axis, consistent scope and units                                    |
| Hover tooltip                      | Joined row                    | Date/time CT, actual MW, forecast MW, signed MW and % variance; unavailable where missing                  |
| Series visibility checkboxes       | Local UI state                | Toggle actual/forecast independently; no network call required                                             |
| Demand variance bar chart          | Joined rows                   | One bar per displayed hourly interval, signed % around zero baseline; no bar for unknown variance          |
| Today's peak demand                | API-01 selected scope         | Peak so far, timestamp and comparable prior-day peak change; rename when historical range selected         |
| Demand readings table              | Joined normalized rows        | Timestamp, actual MW, forecast MW, variance %, quality                                                     |
| Table sorting                      | Normalized interval timestamp | Descending default as shown; sort before pagination, not string sort                                       |
| Reading count and pagination       | Filtered table rows           | Six rows per page as shown (proposed); counts dynamic; reset page on filter changes                        |
| Footer                             | Source metadata               | Show actual provider(s), latest reporting interval, forecast type/policy and units                         |

For longer system-only history, API-07 `response.data[]` (`respondent=ERCO`, `type=D`, `period`, `value`, `value-units`) can power an actual-only series after time verification. Regional filters cannot use EIA. If later enabling daily granularity, define time-weighted average MW, peak MW and total MWh separately; calculate daily variance from matched coverage, not an unweighted average of hourly percentages. No daily aggregation is required by the supplied design.

## 7. Regional Performance

| Figma component             | Source / fields                             | Mapping and behavior                                                                                                                   |
| --------------------------- | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Date range and weather zone | API-01/02                                   | Shared filters; preserve selection on drawer open/close                                                                                |
| Forecast zones summary      | Zone configuration                          | Number of selected zones (eight for All after design update)                                                                           |
| Current total demand        | Actual `total` or sum of selected zones     | Common latest complete snapshot across relevant zones                                                                                  |
| Forecast total demand       | Forecast `systemTotal` or selected zone sum | Same snapshot and forecast policy                                                                                                      |
| Total variance              | Joined totals                               | Calculate from total actual and forecast, not mean of zone percentages                                                                 |
| Snapshot description        | Interval end                                | Hourly reported demand, not instantaneous                                                                                              |
| Forecast zones table        | API-01/02 zone fields                       | Zone name, current MW, own peak today MW, forecast MW, variance %, last reading time                                                   |
| Search forecast zones       | UI state                                    | Case-insensitive matching on configured weather-zone labels; search does not alter summary scope unless explicitly applied as a filter |
| Column sorting              | Normalized values                           | Numeric sort for MW and %, timestamp sort for updated; default current demand descending; nulls last                                   |
| Results / pagination        | Filtered rows                               | Dynamic counts; choose page size during implementation, enough to show eight or paginate                                               |
| Zone row action             | UI state                                    | Open Regional Detail with selected zone and current date range                                                                         |
| Compare like for like panel | Static explanatory copy                     | Same snapshot, zone-specific peaks can occur at different hours; variance formula; revise instantaneous wording                        |

If selected subset is incomplete, do not show a partial sum as total. All-zone system totals use reported totals; regional breakdowns may differ slightly due to rounding or source revisions. Flag material discrepancies for investigation rather than altering provider data.

## 8. Regional Detail drawer

| Figma component             | Source / fields                         | Mapping and behavior                                                                            |
| --------------------------- | --------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Drawer heading              | Zone configuration                      | Selected weather-zone label, e.g. North                                                         |
| Close action                | UI state                                | Close drawer, retain filters/table position and restore focus to triggering row                 |
| Context / comparison note   | Date, snapshot and forecast publication | Same scope and policy as parent table                                                           |
| Current demand              | API-01 selected zone                    | Parent snapshot actual MW                                                                       |
| Forecast demand             | API-02 selected zone                    | Matched forecast MW                                                                             |
| Peak demand                 | API-01 zone series                      | Zone-specific peak in selected range                                                            |
| Demand variance             | Joined zone row                         | Signed percent and MW difference                                                                |
| Today's demand trend        | Joined zone series                      | Hourly actual/forecast lines; CT interval labels                                                |
| Highlighted reading callout | Joined selected/latest row              | Timestamp and matched values/variance; use same interval as displayed context                   |
| Data source panel           | Source and timestamps                   | Provider names, forecast policy, actual interval, forecast publication; no fabricated freshness |
| View demand analytics       | Navigation                              | Open Demand Analytics prefiltered to selected weather zone and date                             |

Drawer is an alternate presentation of existing data, not a separate upstream API. Treat drawer copy/details not legible in the supplied reduced-size image as provisional; verify against full Figma frame before implementing. Use appropriate dialog semantics, keyboard focus management and Escape close for a modal drawer.

## 9. Reports and CSV export

| Figma component             | Source / fields            | Mapping and behavior                                                                    |
| --------------------------- | -------------------------- | --------------------------------------------------------------------------------------- |
| Report type                 | UI state                   | Demand readings only; other types not specified                                         |
| Forecast zones multi-select | Zone configuration         | Selected weather zones; All selects eight, not four                                     |
| Date range                  | API-01/02 target intervals | Selected period, limited by available reported actuals for valid paired export          |
| Data granularity            | UI state                   | Hourly only for MVP                                                                     |
| Export CSV                  | Valid joined rows          | Export all valid selected zone-hour rows, not just preview                              |
| Report preview title / date | Configuration and coverage | Dynamic scope, requested/available period and granularity                               |
| Ready to export badge       | Derived validation         | Ready only if valid configuration, complete retrieval and at least one valid export row |
| Readings summary            | Valid export rows          | Count actual exportable rows; 64 in mockup is illustrative                              |
| Forecast zones summary      | Selected zones             | Dynamic selected count; report missing zones separately                                 |
| Current demand summary      | Actual at common snapshot  | Selected scope total; use system total when all zones selected, label snapshot          |
| Latest four preview rows    | Sorted valid export rows   | Show four latest rows, deterministic secondary zone order; no implied complete export   |
| What's included             | Static explanatory copy    | Actual CSV fields, timezone, valid-row filtering, mode and source                       |
| Export feedback             | UI state                   | Pending, success, error; retain configuration and support retry                         |

### CSV contract (proposed)

The design promises weather/forecast zone, Central Time timestamp, actual MW, forecast MW, variance percent and sample-data flag. Include the following columns, with UTC timestamp and provenance added for reproducibility:

```csv
weather_zone,timestamp_ct,timestamp_utc,actual_mw,forecast_mw,variance_pct,sample_data,actual_source,forecast_source,forecast_published_at_utc,forecast_model
```

- One row per selected zone per valid hour; no system-total row unless explicitly requested as a separate report type. Never sum zone percentages.
- Valid means complete, unambiguous matched data with finite actual/forecast and positive forecast; disclose excluded counts and reasons before export. No silent partial export from failed API pages.
- Preserve numeric precision; percent column numeric without `%`; timestamps ISO 8601, CT includes offset and UTC includes Z. Export ascending timestamp then stable zone order (proposed); preview may show descending.
- Use UTF-8, proper CSV quoting and escaping; protect text fields from spreadsheet formula injection, while preserving valid signed numeric fields. Suggested filename `gridsight-demand-YYYY-MM-DD.csv` (range filenames can include both dates).
- Example design count: 16 hours × 4 zones = 64; revised 8 zones × 16 hours = 128 if every pair is valid. A normal full 24-hour day × 8 = 192; DST days differ. Counts always derived, never hardcoded.
- Generate a browser download from validated normalized data (proposed), without exposing credentials. Export does not require a new external API or database.

## 10. Settings and shared navigation

No Settings screen was supplied. Do not infer an account backend, user management, authentication, or preference persistence from the Alex Morgan mock profile. Sidebar routes, active navigation and collapse are application UI state; tablet icon-only controls need accessible labels. Decide whether Settings is implemented, disabled with clear indication, or removed before release. Filter persistence across navigation is recommended; URL query parameters are a candidate, not a finalized architecture decision.

## 11. Query, pagination and refresh plan

| Dataset           | Required retrieval                                                                                                                       | Proposed refresh                                                                    |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| API-01            | Selected operating dates plus prior comparison range; retrieve all matching hourly pages, decode and sort                                | Every 15 minutes while current view active; historical ranges cached longer         |
| API-02            | Selected target dates, eligible publication window and active model; retrieve matching pages, select one complete vintage per target day | Every 15 minutes for current/future targets; fixed historical vintage cached longer |
| API-07 (optional) | `frequency=hourly`, `data[0]=value`, `facets[respondent][]=ERCO`, `facets[type][]=D`, bounded `start`/`end`, length/offset               | On historical range change; cache e.g. 24 hours, allow manual refresh               |
| API-03–06, 08     | No calls required for supplied screen scope                                                                                              | Disabled until feature defined                                                      |

Refresh intervals are proposed application polling, not provider guarantees. Check actual report cadence, limits, terms and deployment constraints before finalizing. Use server-side credentials, bounded requests, shared caching and deduplication; never request millions of records. ERCOT test `size=10` insufficient for a full view; API-02 default order returns farthest delivery dates first and unpadded string hours. Use the validated query syntax below; honor `_meta.totalPages`, avoid overfetching, and require complete retrieval for metrics claiming full coverage. EIA maximum JSON page size warning indicates pagination is needed for larger results; validate `response.total` against collected rows. Avoid retry storms, use backoff, handle token expiry and rate limits. Keep last successful readings with explicit stale label on failures.

### Validated historical comparison — November 27, 2026

Postman request parameters (both GET, existing ERCOT authentication):

| Parameter                                 | API-01                      | API-02                                        |
| ----------------------------------------- | --------------------------- | --------------------------------------------- |
| `operatingDayFrom` / `operatingDayTo`     | `2026-11-27` / `2026-11-27` | —                                             |
| `deliveryDateFrom` / `deliveryDateTo`     | —                           | `2026-11-27` / `2026-11-27`                   |
| `postedDatetimeFrom` / `postedDatetimeTo` | —                           | `2026-11-26T00:00:00` / `2026-11-26T23:59:59` |
| `inUseFlag`                               | —                           | `true`                                        |
| `size`                                    | `100`                       | `1000`                                        |
| `page`                                    | `1`                         | `1`                                           |

API-01 returned 24 records; API-02 returned 576 records, grouped into 24 publications with 24 unique target hours each. Both returned one page. Request `size` is distinct from response `_meta.pageSize`; `pageSize` as a request parameter returned HTTP 400. The latest prior-day publication was `2026-11-26T23:30:00`, model `X`, all in-use flags true and DST flags false. The 24 target hours matched the actual data after numeric hour normalization. The proposed historical policy `prior-day-latest-complete-v1` selects the latest eligible complete prior-day publication before local midnight, with one unambiguous in-use record per target interval; if no complete vintage exists, report missing/incomplete coverage rather than mixing vintages. Do not hardcode the model or publication time. This is a project comparison policy, not a claim of an official ERCOT day-ahead product. Future-only forecasts use a separate latest-eligible policy.

| Regression metric                         | Expected value |
| ----------------------------------------- | -------------: |
| Matched system intervals                  |             24 |
| Actual peak (HE 08)                       |   55,933.82 MW |
| Forecast peak (HE 08)                     |   55,348.05 MW |
| Mean absolute error (MAE)                 |      461.25 MW |
| Mean absolute percentage error (MAPE)     |        0.8965% |
| Mean signed error (actual minus forecast) |       37.07 MW |

MAE = mean of absolute actual-minus-forecast differences; MAPE = mean of absolute differences divided by actual demand, multiplied by 100, excluding invalid or zero actuals and disclosing valid count. Signed variance percent uses forecast as denominator, not actual. Metrics use unrounded source values; display rounding only. The sample validates a normal 24-hour day, not DST transition behavior, multi-page retrieval, seven-day future completeness or production limits. Preserve operating date + numeric hour ending + DST flag for source identity; HE 24 is the following midnight in canonical time. Verify provider timezone/flag semantics before production UTC conversion.

## 12. UI states and acceptance tests

| Scenario                                  | Expected behavior                                                                     |
| ----------------------------------------- | ------------------------------------------------------------------------------------- |
| Initial fetch                             | Skeleton/loading state, no fake zero values                                           |
| Successful response                       | Render dynamic counts, source, scope and latest interval                              |
| Actual available, forecast missing        | Actual chart/card remains; forecast/variance unavailable; row partial                 |
| Forecast exists, actual absent            | Forecast may be shown separately; no actual comparison; row partial                   |
| No selected records                       | Explicit empty state, export disabled                                                 |
| Incomplete page retrieval                 | Show partial/error state; do not claim full period or complete export                 |
| Stale response                            | Keep last successful data, label reporting age and retry                              |
| Zero forecast or invalid numeric string   | No percentage division, flag affected metric                                          |
| Forecast model changes                    | Use eligible in-use model; no hardcoded X                                             |
| Duplicate forecast at same target/vintage | Resolve only by documented source rule, otherwise flag conflict                       |
| Unpadded hour and 24:00                   | Chronological correct interval sort and date rollover                                 |
| DST spring/fall                           | Correct 23/25-hour local-day handling, unique UTC identifiers                         |
| Zone scope change                         | All components use same scope; no hidden system fallback                              |
| Different regional peak times             | System peak derived from system interval series only                                  |
| Prior day incomplete                      | Compare like-for-like or show unavailable                                             |
| CSV pagination                            | Export all valid selected rows, not only table preview                                |
| Tablet layout                             | Same data and filter semantics, readable chart/table and keyboard-accessible controls |
| Sample mode                               | Explicit label and CSV flag; no mixed real/sample results                             |

## 13. Decisions and remaining blockers

- [x] Eight weather zones and terminology reviewed in revised Figma designs.
- [x] Historical prior-day forecast selection tested; use forecast demand terminology, not official day-ahead product claims.
- [ ] Verify ERCOT time conventions, DSTFlag and EIA period timezone/interval semantics before production joins.
- [x] Test date/publication/in-use filters, single-page retrieval and one full overlapping actual/forecast day.
- [ ] Test multi-page retrieval, future seven-day coverage and longer ranges.
- [ ] Approve deviation threshold, comparison coverage, default filters, polling, CSV additions and quality rules proposed above.
- [x] Revised Figma wording, counts, drawer and tablet layouts reviewed.
- [ ] Implement and verify dynamic labels and data states; Settings/profile behavior remains deferred.
- [ ] Decide whether API-07 historical view belongs in MVP; keep API-03–06 and API-08 deferred unless new screens supplied.
- [ ] Finalize application architecture, interfaces and test fixtures after these decisions.

**Completion definition:** every supplied demand-workspace component has a proposed data mapping; production readiness requires resolving the checklist. The matched historical day establishes core comparison feasibility, not full production readiness.
