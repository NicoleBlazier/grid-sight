> Historical design/API reference (Nov 28, 2026). Current implementation and limitations are documented in [API integration](API-INTEGRATION.md) and [Data reliability](DATA-RELIABILITY.md). Earlier pending items may have been superseded.

# GridSight — API Data Dictionary

**Version:** 1.1 · **Response samples:** November 28, 2026\
**Status:** All eight endpoints returned successful responses; sample schemas inspected. Core historical actual/forecast query and join validated; production limits and time semantics remain open.

## 1. Source inventory

| ID     | Provider | Dataset                                           | Resolution                    | Endpoint path                                   |
| ------ | -------- | ------------------------------------------------- | ----------------------------- | ----------------------------------------------- |
| API-01 | ERCOT    | Actual system load by weather zone                | Hourly                        | `/np6-345-cd/act_sys_load_by_wzn`               |
| API-02 | ERCOT    | Seven-day load forecast by model and weather zone | Hourly target                 | `/np3-565-cd/lf_by_model_weather_zone`          |
| API-03 | ERCOT    | Fuel mix and monthly capacity                     | 5-minute sample               | `/api/1/services/read/dashboards/fuel-mix.json` |
| API-04 | ERCOT    | Hourly resource outage capacity                   | Hourly target                 | `/np3-233-cd/hourly_res_outage_cap`             |
| API-05 | ERCOT    | Real-time settlement point prices                 | 15-minute settlement interval | `/np6-905-cd/spp_node_zone_hub`                 |
| API-06 | ERCOT    | Day-ahead settlement point prices                 | Hourly                        | `/np4-190-cd/dam_stlmnt_pnt_prices`             |
| API-07 | EIA      | Historical actual electricity demand              | Hourly                        | `/electricity/rto/region-data/data/`            |
| API-08 | EIA      | Historical net generation by fuel                 | Hourly                        | `/electricity/rto/fuel-type-data/data/`         |

Base URLs:

- ERCOT report API (01, 02, 04–06): `https://api.ercot.com/api/public-reports`
- ERCOT public dashboard (03): `https://www.ercot.com`
- EIA (07–08): `https://api.eia.gov/v2`

All requests are GET. ERCOT report requests use a bearer token and `Ocp-Apim-Subscription-Key`; API-03 was tested without authentication. EIA uses `api_key` as a query parameter. Keep credentials server-side and redact secrets from logs, URLs shared publicly, fixtures and repository history. Never commit `.env` or actual credentials.

## 2. Shared ERCOT report response envelope

Applies to API-01, 02, 04, 05 and 06. Observed properties:

| JSON path                                       | Type     | Meaning                                                 |
| ----------------------------------------------- | -------- | ------------------------------------------------------- |
| `_meta.totalRecords`                            | number   | Total matching records                                  |
| `_meta.pageSize`                                | number   | Page size                                               |
| `_meta.totalPages`                              | number   | Number of pages                                         |
| `_meta.currentPage`                             | number   | Current page                                            |
| `_meta.query.parameterCount`                    | number   | Reported filter count                                   |
| `_meta.query.parameters`                        | object   | Applied filter metadata                                 |
| `_meta.query.sortedBy`                          | string   | Server sorting                                          |
| `report.reportName`, `report.reportDisplayName` | string   | Report identifiers and display name                     |
| `report.reportId`, `report.reportEMIL`          | string   | Report identifiers                                      |
| `report.downloadLimit`                          | number   | Report download limit (not necessarily page size limit) |
| `fields[]`                                      | object[] | Column definitions                                      |
| `fields[].name`, `label`, `dataType`            | string   | Column name, display label and declared type            |
| `fields[].cardinality`                          | number   | One-based column position                               |
| `fields[].searchable`, `sortable`, `hasRange`   | boolean  | Query capabilities                                      |
| `data[][]`                                      | array[]  | Positional rows                                         |
| `_links.self.href`, `_links.parent.href`        | string   | Resource links                                          |

Use metadata to decode rows, not a hardcoded column order. Validate row length and type; handle missing or invalid values explicitly. All five sample reports used `size=10`; this is a test size, not sufficient for most dashboard views. Retrieve filtered pages only, never the entire archive. API-01 and API-02 date/publication filters and `size`/`page` are validated below; other filters, sorting overrides and maximum page sizes remain open.

## 3. API-01 — Actual Electricity Demand

**Report:** 13101 / NP6-345-CD. Default sort: `operatingDay: DESC,hourEnding: ASC`.

| Index (0-based) | API field      | Declared type | Unit        | Proposed normalized property |
| --------------: | -------------- | ------------- | ----------- | ---------------------------- |
|               0 | `operatingDay` | DATE          | date        | `date`                       |
|               1 | `hourEnding`   | STRING        | hour ending | `hourEnding`                 |
|               2 | `coast`        | DOUBLE        | MW          | `zones.coast`                |
|               3 | `east`         | DOUBLE        | MW          | `zones.east`                 |
|               4 | `farWest`      | DOUBLE        | MW          | `zones.farWest`              |
|               5 | `north`        | DOUBLE        | MW          | `zones.north`                |
|               6 | `northC`       | DOUBLE        | MW          | `zones.northCentral`         |
|               7 | `southern`     | DOUBLE        | MW          | `zones.southern`             |
|               8 | `southC`       | DOUBLE        | MW          | `zones.southCentral`         |
|               9 | `west`         | DOUBLE        | MW          | `zones.west`                 |
|              10 | `total`        | DOUBLE        | MW          | `demandMw`                   |
|              11 | `DSTFlag`      | BOOLEAN       | —           | `dstFlag`                    |

Observed first row:

```json
[
  "2026-11-27",
  "01:00",
  11811.36,
  1858.93,
  7588.28,
  1427.26,
  14067.54,
  3926.83,
  7904.91,
  2042.65,
  50627.75,
  false
]
```

**Mapping:** Executive Overview and Demand Analytics: latest reported hourly load, demand trends, regional demand, peak and average load. Use reported `total` rather than recomputing from rounded zone values. Latest sample row is not necessarily the latest available record. Fetch the relevant operating date(s) and full time window. This is reported hourly load, not instantaneous demand.

## 4. API-02 — Seven-Day Demand Forecast

**Report:** 14837 / NP3-565-CD. Default sort: `postedDatetime: DESC,deliveryDate: DESC,hourEnding: ASC`.

| Index | API field        | Declared type | Unit        | Proposed normalized property |
| ----: | ---------------- | ------------- | ----------- | ---------------------------- |
|     0 | `postedDatetime` | DATETIME      | datetime    | `publishedAt`                |
|     1 | `deliveryDate`   | DATE          | date        | `date`                       |
|     2 | `hourEnding`     | STRING        | hour ending | `hourEnding`                 |
|     3 | `coast`          | DOUBLE        | MW          | `zones.coast`                |
|     4 | `east`           | DOUBLE        | MW          | `zones.east`                 |
|     5 | `farWest`        | DOUBLE        | MW          | `zones.farWest`              |
|     6 | `north`          | DOUBLE        | MW          | `zones.north`                |
|     7 | `northCentral`   | DOUBLE        | MW          | `zones.northCentral`         |
|     8 | `southCentral`   | DOUBLE        | MW          | `zones.southCentral`         |
|     9 | `southern`       | DOUBLE        | MW          | `zones.southern`             |
|    10 | `west`           | DOUBLE        | MW          | `zones.west`                 |
|    11 | `systemTotal`    | DOUBLE        | MW          | `demandMw`                   |
|    12 | `model`          | STRING        | —           | `model`                      |
|    13 | `inUseFlag`      | BOOLEAN       | —           | `inUse`                      |
|    14 | `DSTFlag`        | BOOLEAN       | —           | `dstFlag`                    |

Observed selected-model row:

```json
[
  "2026-11-28T09:30:00",
  "2026-12-05",
  "1:00",
  11803.4004,
  1478.67,
  7423.0898,
  1283.0601,
  12115.9004,
  7077.5,
  3922.45,
  1978.5699,
  47082.6406,
  "X",
  true,
  false
]
```

**Mapping:** Executive Overview and Demand Analytics: seven-day forecast, predicted peak, forecast by zone, actual-versus-forecast. Select the appropriate publication and `inUseFlag === true`; do not hardcode model X. Verify one selected record per target interval, and report missing or conflicting selection rather than silently blending models. Parse hours numerically (`1:00`, `10:00`, etc.). Forecast accuracy must use forecasts issued before the target interval, with a defined lead time. Actual and forecast zone field names and order differ.

## 5. API-03 — Generation Mix

Observed structure (abbreviated):

```json
{
  "lastUpdated": "2026-11-28 10:16:00-0600",
  "monthlyCapacity": { "Power Storage": 20948, "Solar": 40226 },
  "data": {
    "2026-11-27": {
      "2026-11-27 00:00:00-0600": {
        "Power Storage": { "gen": 310.577606201172 },
        "Power Storage Charging": { "gen": 0 },
        "Power Storage Discharging": { "gen": 310.577606201172 }
      }
    }
  }
}
```

| JSON path                         | Observed type | Meaning / unit                    |
| --------------------------------- | ------------- | --------------------------------- |
| `lastUpdated`                     | string        | Feed update timestamp with offset |
| `monthlyCapacity`                 | object        | Capacity by fuel, MW              |
| `data[date][timestamp]`           | object        | Generation snapshot               |
| `data[date][timestamp][fuel].gen` | number        | Generation/output, MW             |

| Exact fuel key              | Proposed normalized key | Observed monthly capacity (MW) |
| --------------------------- | ----------------------- | -----------------------------: |
| `Natural Gas`               | `naturalGas`            |                         69,569 |
| `Coal and Lignite`          | `coal`                  |                         13,705 |
| `Nuclear`                   | `nuclear`               |                          5,268 |
| `Wind`                      | `wind`                  |                         40,405 |
| `Solar`                     | `solar`                 |                         40,226 |
| `Hydro`                     | `hydro`                 |                            579 |
| `Other`                     | `other`                 |                              0 |
| `Power Storage`             | `batteryNet`            |                         20,948 |
| `Power Storage Charging`    | `batteryCharging`       |        Not supplied separately |
| `Power Storage Discharging` | `batteryDischarging`    |        Not supplied separately |

**Mapping:** Executive Overview and Generation Mix: latest generation, generation share, capacity by fuel, storage output and recent generation trends. Flatten date/timestamp keys; preserve offset and sort timestamps. Storage net output includes charging/discharging: observed positive discharge and negative charge. Do not sum net storage and its two breakdown fields together. For a positive-output mix chart, exclude negative charging and label the denominator; net output is a separate metric. Monthly capacity is not currently available dispatchable capacity or operating reserves. Public dashboard feed retention and stability are not confirmed; use EIA for longer historical windows.

## 6. API-04 — Outages & Reliability

**Report:** 13103 / NP3-233-CD. Default sort: `postedDatetime: DESC,operatingDate: DESC,hourEnding: ASC`.

| Index | API field                            | Declared type | Unit        | Proposed normalized property |
| ----: | ------------------------------------ | ------------- | ----------- | ---------------------------- |
|     0 | `postedDatetime`                     | DATETIME      | datetime    | `publishedAt`                |
|     1 | `operatingDate`                      | DATE          | date        | `date`                       |
|     2 | `hourEnding`                         | INTEGER       | hour ending | `hourEnding`                 |
|     3 | `totalResourceMWZoneSouth`           | INTEGER       | MW          | `resource.south`             |
|     4 | `totalResourceMWZoneNorth`           | INTEGER       | MW          | `resource.north`             |
|     5 | `totalResourceMWZoneWest`            | INTEGER       | MW          | `resource.west`              |
|     6 | `totalResourceMWZoneHouston`         | INTEGER       | MW          | `resource.houston`           |
|     7 | `totalIRRMWZoneSouth`                | INTEGER       | MW          | `irr.south`                  |
|     8 | `totalIRRMWZoneNorth`                | INTEGER       | MW          | `irr.north`                  |
|     9 | `totalIRRMWZoneWest`                 | INTEGER       | MW          | `irr.west`                   |
|    10 | `totalIRRMWZoneHouston`              | INTEGER       | MW          | `irr.houston`                |
|    11 | `totalNewEquipResourceMWZoneSouth`   | INTEGER       | MW          | `newEquipment.south`         |
|    12 | `totalNewEquipResourceMWZoneNorth`   | INTEGER       | MW          | `newEquipment.north`         |
|    13 | `totalNewEquipResourceMWZoneWest`    | INTEGER       | MW          | `newEquipment.west`          |
|    14 | `totalNewEquipResourceMWZoneHouston` | INTEGER       | MW          | `newEquipment.houston`       |

Observed first row:

```json
[
  "2026-11-28T10:00:48",
  "2026-12-05",
  1,
  4418,
  4379,
  1200,
  6422,
  581,
  1214,
  1807,
  0,
  474,
  1387,
  1113,
  31
]
```

**Mapping:** Executive Overview and Outages & Reliability: reported resource outage capacity by zone and projected hourly outage trends. IRR means intermittent renewable resource. Confirm report definitions and whether IRR/new equipment values overlap the total resource category before aggregating across categories; until then keep categories separate. Select target operating hour and publication explicitly. The first sample is a future projection, not a current outage reading. No DST flag in observed schema. No customer outage count, individual incident count, operating reserve value, reliability score or planned/unplanned split is directly supplied. Four outage zones are not the eight demand weather zones.

## 7. API-05 — Real-Time Electricity Prices

**Report:** 12301 / NP6-905-CD. Default sort: `deliveryDate: DESC,deliveryHour: ASC,deliveryInterval: ASC`.

| Index | API field              | Declared type | Unit     | Proposed normalized property |
| ----: | ---------------------- | ------------- | -------- | ---------------------------- |
|     0 | `deliveryDate`         | DATE          | date     | `date`                       |
|     1 | `deliveryHour`         | INTEGER       | hour     | `deliveryHour`               |
|     2 | `deliveryInterval`     | INTEGER       | interval | `deliveryInterval`           |
|     3 | `settlementPoint`      | STRING        | —        | `settlementPoint`            |
|     4 | `settlementPointType`  | STRING        | —        | `settlementPointType`        |
|     5 | `settlementPointPrice` | DOUBLE        | USD/MWh  | `priceUsdPerMWh`             |
|     6 | `DSTFlag`              | BOOLEAN       | —        | `dstFlag`                    |

Observed first row:

```json
["2026-11-28", 1, 1, "BR_VHB6CT7_8", "RN", 16.75, false]
```

**Mapping:** Executive Overview and Energy Price Trends: latest settlement price, min/max/mean, price trends and regional comparison. Filter to a named settlement point or explicitly defined set. Sample includes resource nodes and other point types, not the intended load zones. Proposed load zones: `LZ_HOUSTON`, `LZ_NORTH`, `LZ_SOUTH`, `LZ_WEST`; verify filtered records and point type before use. Do not label an arbitrary node price as a system-wide price. Retain negative prices. Confirm interval numbering and hour-ending timestamp conversion.

## 8. API-06 — Day-Ahead Electricity Prices

**Report:** 12331 / NP4-190-CD. Default sort: `deliveryDate: DESC,hourEnding: ASC,settlementPoint: ASC`.

| Index | API field              | Declared type | Unit        | Proposed normalized property |
| ----: | ---------------------- | ------------- | ----------- | ---------------------------- |
|     0 | `deliveryDate`         | DATE          | date        | `date`                       |
|     1 | `hourEnding`           | STRING        | hour ending | `hourEnding`                 |
|     2 | `settlementPoint`      | STRING        | —           | `settlementPoint`            |
|     3 | `settlementPointPrice` | DOUBLE        | USD/MWh     | `priceUsdPerMWh`             |
|     4 | `DSTFlag`              | BOOLEAN       | —           | `dstFlag`                    |

Observed first row:

```json
["2026-11-28", "01:00", "7RNCHSLR_ALL", 18.54, false]
```

**Mapping:** Energy Price Trends and optional Executive Overview comparison. Filter to the same settlement points and delivery intervals as API-05. No `settlementPointType` in this response. Day-ahead prices are market-cleared values, not predictions of real-time prices. For hourly comparison, average four valid real-time quarter-hour prices for the same delivery hour; missing intervals must be marked incomplete. Compute spread as real-time hourly average minus day-ahead price. This is a time-weighted comparison, not a load-weighted market cost.

## 9. Shared EIA response envelope

| JSON path                         | Observed type       | Meaning                          |
| --------------------------------- | ------------------- | -------------------------------- |
| `warnings[]`                      | object[] (optional) | Warnings, e.g. incomplete return |
| `response.total`                  | string              | Total matching records           |
| `response.dateFormat`             | string              | Reported period format           |
| `response.frequency`              | string              | Frequency                        |
| `response.data[]`                 | object[]            | Named-property records           |
| `response.description`            | string              | Dataset description              |
| `request.command`                 | string              | Route requested                  |
| `request.params`                  | object              | Echoed parameters                |
| `apiVersion`, `ExcelAddInVersion` | string              | Version metadata                 |

Read `response.data` and compare returned length with total. Numeric `value` strings must be parsed only after validation; absent, empty or invalid values must remain missing, not zero. Check warnings even on HTTP 200. EIA advertises a 5,000-row JSON limit in the supplied warning; use bounded queries and offsets for larger results. Avoid logging echoed request parameters containing secrets.

## 10. API-07 — Historical Electricity Demand

Corrected sample returned 24 hourly actual demand records for ERCO on November 27, 2026 (API period labels).

| API field         | Observed type  | Meaning                  | Proposed normalized property |
| ----------------- | -------------- | ------------------------ | ---------------------------- |
| `period`          | string         | Hourly period            | `period`                     |
| `respondent`      | string         | Balancing authority code | `respondent`                 |
| `respondent-name` | string         | Authority name           | `respondentName`             |
| `type`            | string         | Data type (`D`)          | `type`                       |
| `type-name`       | string         | Data type label          | `typeName`                   |
| `value`           | numeric string | Hourly energy, MWh       | `energyMWh`                  |
| `value-units`     | string         | `megawatthours`          | `units`                      |

Observed record:

```json
{
  "period": "2026-11-27T23",
  "respondent": "ERCO",
  "respondent-name": "Electric Reliability Council of Texas, Inc.",
  "type": "D",
  "type-name": "Demand",
  "value": "48968",
  "value-units": "megawatthours"
}
```

Verified test parameters (plus private `api_key`):

| Parameter              | Value           |
| ---------------------- | --------------- |
| `frequency`            | `hourly`        |
| `data[0]`              | `value`         |
| `facets[respondent][]` | `ERCO`          |
| `facets[type][]`       | `D`             |
| `start`                | `2026-11-27T00` |
| `end`                  | `2026-11-27T23` |
| `length`               | `24`            |

**Mapping:** Demand Analytics: historical hourly trends, period energy totals, historical averages, comparable-period changes. Sort ascending. EIA period timezone/hour-ending semantics need to be confirmed before joining ERCOT data or assigning local calendar dates. An hourly MWh value divided by one hour gives average MW, not instantaneous MW.

## 11. API-08 — Historical Generation Mix

Corrected sample reported 192 matching records and returned 10 (requested length). Eight fuel types observed for one complete hour.

| API field         | Observed type  | Meaning                    | Proposed normalized property |
| ----------------- | -------------- | -------------------------- | ---------------------------- |
| `period`          | string         | Hourly period              | `period`                     |
| `respondent`      | string         | Balancing authority code   | `respondent`                 |
| `respondent-name` | string         | Authority name             | `respondentName`             |
| `fueltype`        | string         | Fuel code                  | `fuelType`                   |
| `type-name`       | string         | Fuel name                  | `fuelName`                   |
| `value`           | numeric string | Hourly net generation, MWh | `energyMWh`                  |
| `value-units`     | string         | `megawatthours`            | `units`                      |

Observed record:

```json
{
  "period": "2026-11-27T23",
  "respondent": "ERCO",
  "respondent-name": "Electric Reliability Council of Texas, Inc.",
  "fueltype": "BAT",
  "type-name": "Battery storage",
  "value": "722",
  "value-units": "megawatthours"
}
```

| Observed code | Observed label  | Proposed common key |
| ------------- | --------------- | ------------------- |
| BAT           | Battery storage | `batteryNet`        |
| COL           | Coal            | `coal`              |
| NG            | Natural Gas     | `naturalGas`        |
| NUC           | Nuclear         | `nuclear`           |
| OTH           | Other           | `other`             |
| SUN           | Solar           | `solar`             |
| WAT           | Hydro           | `hydro`             |
| WND           | Wind            | `wind`              |

Verified test parameters (plus private `api_key`): same as API-07 except omit `facets[type][]` and use `length=10`. For this complete 24-hour sample, request at least 192 rows (e.g. `length=500`) and check actual coverage; do not assume eight fuel types will always be present. Preserve unfamiliar codes rather than dropping them silently.

**Mapping:** Generation Mix: historical stacked generation charts, fuel totals, renewable energy share and period comparisons. Group by period and fuel. Battery values can be negative (sample: -7078 MWh), so distinguish net energy from positive generation share. EIA net generation and ERCOT dashboard snapshots may differ in methodology; do not splice them as if identical without validation.

## 12. Current dashboard mapping

| Page                                   | Sources             | Scope                                                        |
| -------------------------------------- | ------------------- | ------------------------------------------------------------ |
| Executive Overview                     | 01, 02              | Latest reported hourly demand, forecast, zone breakdown      |
| Demand Analytics                       | 01, 02; 07 optional | Hourly actual/forecast and variance; optional system history |
| Regional Performance and detail drawer | 01, 02              | Eight weather zones, shared snapshot and trends              |
| Reports                                | 01, 02              | Filtered demand data and CSV export                          |

Generation, outage and pricing datasets (03–06, 08) remain documented for future features but are excluded from the initial demand-focused UI. See [Data Mapping](DATA-MAPPING.md) for component-level details.

## 13. Proposed normalization and calculations

- **Time:** normalize to UTC timestamps after confirming each source's time basis and interval semantics. Display in `America/Chicago` with CST/CDT as appropriate. Handle `24:00`, repeated/missing DST hours, unpadded strings and explicit offsets. Preserve original date/hour/DST fields for debugging. Test DST flag meaning rather than assuming it indicates the general summer offset.
- **Power / energy:** MW internally; GW = MW / 1000. MWh is energy, not power. Sum complete hourly MWh to compute period energy. For five-minute MW samples, energy estimation requires interval integration and validated sample semantics.
- **Demand:** maximum, minimum and mean across defined complete intervals. Daily peak means maximum reported hourly value, not instantaneous system peak. Change % = (current - baseline) / baseline × 100 when baseline is nonzero. Compare equivalent windows.
- **Generation:** net output = sum of fuel output including battery net once; positive-output mix = sum of positive included output values. Renewable share (proposed) = wind + solar + hydro divided by positive-output total × 100; disclose included fuels and storage convention. For historical share use energy sums. No division by zero. Capacity utilization is output / relevant capacity, not operating reserve or availability.
- **Prices:** USD/MWh; negative values valid. Arithmetic mean for equal-length intervals; standard deviation only with a defined window and sufficient data. Explicit settlement-point label. No unsupported statewide price average.
- **Missing data:** represent as `null` or missing with explicit quality metadata. Do not fabricate zeros or interpolate silently. Flag incomplete periods and distinguish stale data from current data.
- **Identity:** actual load by normalized interval; forecast by publication, target interval and model; outage by publication and target interval; prices by market, settlement point, interval and point type where needed; EIA by respondent, period and type/fuel. Preserve DST distinctions; do not discard revised records without a defined policy.
- **Architecture proposal:** server-side API clients, response validation, provider adapters, normalized domain types, derived metrics and reusable React components. Cache bounded requests, deduplicate concurrent fetches, handle rate limits and token expiry, and show last successful data timestamps. Refresh cadence, cache TTL and deployment details are not yet decided.

## 14. Validation / acceptance criteria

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

- [x] All eight endpoint response samples collected successfully.
- [x] Confirm actual API field names and observed primitive types.
- [x] Correct EIA historical demand and fuel queries (ERCO, numeric values).
- [x] Verify core date/publication filters and single-page retrieval for API-01 and API-02 on November 27.
- [ ] Verify maximum page sizes, multiple pages, longer ranges, future seven-day coverage and other report filters.
- [ ] Test target settlement points for both price endpoints.
- [ ] Confirm outage category inclusion rules and report units from provider definitions.
- [ ] Confirm EIA period timezone/interval semantics, ERCOT DST flag semantics and cross-provider alignment.
- [ ] Verify fuel-mix feed retention, update behavior and capacity definitions.
- [x] Map supplied demand-focused Figma screens in companion Data Mapping; eight weather zones and hourly terminology reviewed.
- [ ] Verify rendered implementation against designs; unsupported future features remain deferred.
- [ ] Define exact KPI denominators, comparison windows, rounding and missing-data policies with design review.
- [ ] Test production queries, caching, authentication expiry and deployment constraints.

## 15. Sources and scope

Primary evidence: user-provided Postman responses in the GridSight project conversation, including corrected API-07 and API-08 samples. API-03 sample is a partial extract of the nested feed. Field names, order, example records and metadata above come from those responses. Units for ERCOT report fields and market interval interpretations are domain conventions to verify against official report definitions; normalized field names, formulas and page mappings are implementation proposals, not provider guarantees. No live API requests were made in preparing this document.

Provider documentation entry points for subsequent verification:

- ERCOT: https://www.ercot.com/services/mdt/data-portal
- ERCOT API portal: https://apiexplorer.ercot.com/
- EIA API documentation: https://www.eia.gov/opendata/documentation.php

Suggested repository location: `docs/API-DATA-DICTIONARY.md`.
