import { readPreferences } from '../data/workspacePreferences'
import { centralToday } from '../data/live/overview'
import { refreshInterval } from '../data/live/refreshPolicy'
import { useQuery } from '@tanstack/react-query'
import { ApiRequestError, fetchEiaDay, fetchErcotDay, isDemandDate } from '../data/live/apiClient'

const cacheOptions = {
  staleTime: 5 * 60 * 1000,
  gcTime: 30 * 60 * 1000,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
  refetchIntervalInBackground: false,
  retry: (failureCount: number, error: Error) =>
    failureCount < 1 &&
    error instanceof ApiRequestError &&
    (error.status === null || error.status >= 500),
}

export function useErcotDay(date: string, enabled = true) {
  return useQuery({
    ...cacheOptions,
    queryKey: ['demand', 'ERCOT', date] as const,
    refetchInterval: () =>
      readPreferences().autoRefresh ? refreshInterval('ERCOT', [date], centralToday()) : false,
    queryFn: ({ signal }) => fetchErcotDay(date, signal),
    enabled: enabled && isDemandDate(date),
  })
}

export function useEiaDay(date: string, enabled = true) {
  return useQuery({
    ...cacheOptions,
    queryKey: ['demand', 'EIA', date] as const,
    queryFn: ({ signal }) => fetchEiaDay(date, signal),
    enabled: enabled && isDemandDate(date),
  })
}
