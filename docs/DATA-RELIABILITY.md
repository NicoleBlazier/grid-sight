# Data reliability

## Time and coverage

Operating dates use America/Chicago. EIA UTC hour endings are queried strictly after Central midnight through the next Central midnight inclusive. Hourly MWh is numerically equivalent to average MW over a one-hour interval. ERCOT joins operating date, numeric hour ending and DST flag. Normal days have 24 hours, spring 23 (HE03 omitted), fall 25 (HE02 repeated with distinct flags). Exact ERCOT transition-day offsets are not asserted; corresponding CSV timestamps remain blank. Complete numeric coverage is required for daily averages. Missing values are not zero-filled; ordinary missing hours produce null gaps; entirely empty days remain empty.

## Failure handling

Actual and forecast sources are validated independently. A successful side remains visible when the other fails. Completely failed dates are identified; CSV is disabled when a selected day fails entirely. Partial-side CSV values remain blank with quality indicators. Cached results after failed refresh may be marked stale. No automatic sample fallback. CSV exports all selected rows, not only the preview, with source, publication, sample/stale flags, period convention and retrieval time.

## Caching and refresh

Server cache: 64 entries per instance; current/future forecast 60 seconds, other recent data five minutes, older data 15 minutes. Empty or explicitly partial EIA results at most 30 seconds; nonempty partial ERCOT without coverage metadata may use normal TTL. Failed responses are not cached. Concurrent identical requests coalesce. Original retrieval time is preserved. HIT/MISS/COALESCED diagnostics; browser cache disabled. No shared persistence across cold starts.

Current/mixed ERCOT dates poll every five minutes; future-only every minute; historical-only and EIA do not interval-poll. Background polling and focus/reconnect refetch disabled. Manual refresh can use server cache. No automatic midnight rollover. Settings can disable polling.

Rate limits: 60 requests/client/minute and 240 per instance/minute, including hits. HTTP 429 carries Retry-After. Shared browser-module cooldown respects seconds or HTTP-date; reload/new tabs reset it. Partial ERCOT success may mask a 429 and upstream 429 may surface as 502. Limits are not verified provider quotas; shared production protection remains necessary.
