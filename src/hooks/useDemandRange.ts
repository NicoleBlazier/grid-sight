import { readPreferences } from '../data/workspacePreferences'
import { centralToday } from '../data/live/overview'
import { refreshInterval } from '../data/live/refreshPolicy'
import { useQuery } from '@tanstack/react-query'
import { ApiRequestError, fetchErcotDay, fetchEiaDay } from '../data/live/apiClient'
import { rangeDates } from '../data/live/dateRange'
import type { DateRange } from '../components/interactive/DateRangePicker'
import type { ErcotDay, EiaDay } from '../data/live/types'

export interface DemandRangeResult {
  days: (ErcotDay | EiaDay)[]
  failedDates: string[]
}

export function useDemandRange(source: 'ERCOT' | 'EIA', range: DateRange, maxDate?: string) {
  const dates = rangeDates(range, maxDate)
  return useQuery({
    queryKey: ['demand-range', source, range.start, range.end, maxDate ?? null] as const,
    enabled: dates.length > 0,
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchIntervalInBackground: false,
    refetchInterval: () =>
      readPreferences().autoRefresh ? refreshInterval(source, dates, centralToday()) : false,
    retry: false,
    queryFn: async ({ signal }): Promise<DemandRangeResult> => {
      if (!dates.length) throw new ApiRequestError('Choose a range of one to seven days.', 400)
      const result: (ErcotDay | EiaDay)[] = []
      const failedDates: string[] = []
      for (const [index, date] of dates.entries()) {
        if (signal.aborted) throw new DOMException('Request cancelled', 'AbortError')
        try {
          result.push(
            await (source === 'ERCOT' ? fetchErcotDay(date, signal) : fetchEiaDay(date, signal)),
          )
        } catch (error) {
          if (signal.aborted) throw new DOMException('Request cancelled', 'AbortError')
          if (error instanceof ApiRequestError && error.status === 429) {
            if (!result.length) throw error
            failedDates.push(...dates.slice(index))
            break
          }
          failedDates.push(date)
        }
      }
      if (!result.length)
        throw new ApiRequestError('No selected dates could be retrieved. Refresh to retry.')
      return { days: result, failedDates }
    },
  })
}
