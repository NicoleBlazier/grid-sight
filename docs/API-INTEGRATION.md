# API integration

Three live data endpoints are used: `/.netlify/functions/ercot-actual?date=YYYY-MM-DD`, `ercot-forecast` and `eia-demand` under the same function prefix. `health` checks configuration presence. ERCOT actual report is `np6-345-cd/act_sys_load_by_wzn`; forecast is `np3-565-cd/lf_by_model_weather_zone`. EIA uses `electricity/rto/region-data/data/`, respondent ERCO, demand type D, hourly frequency. Other researched datasets are deferred.

ERCOT authenticates server-side with a cached token and subscription key; one authentication retry on 401. Report pagination is bounded at ten pages and validates total record counts and field consistency. EIA omits request echo to avoid exposing its key. See [dictionary](API-DATA-DICTIONARY.md) for original source schemas.

Historical comparison uses the latest in-use prior-day forecast publication, without mixing revisions. Future dates through six days ahead use current Central Time publication day, with no older-publication fallback; future actuals are unavailable. Overview and Regional are single-day snapshots; Demand and Reports support up to seven inclusive days. EIA is system-only. All-zone ERCOT metrics use the reported system total; regional share uses system total as denominator.

Local endpoint checks on November 27 returned 24 actual and 576 raw forecast rows; the selected forecast publication had 24 hours. Counts depend on source availability. November 1 forecast returned 600 raw rows and the latest publication preserved both repeated HE02 records.
