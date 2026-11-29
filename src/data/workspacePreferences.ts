import { WEATHER_ZONES, type WeatherZone } from '../components/interactive/weatherZones'
export interface WorkspacePreferences {
  date: 'today' | 'yesterday'
  source: 'ercot' | 'eia'
  granularity: 'hourly' | 'daily'
  zones: WeatherZone[]
  autoRefresh: boolean
  collapsed: boolean
}
const key = 'gridsight.workspace.v1'
export function defaultPreferences(): WorkspacePreferences {
  return {
    date: 'yesterday',
    source: 'ercot',
    granularity: 'hourly',
    zones: WEATHER_ZONES.map((z) => z.value),
    autoRefresh: true,
    collapsed: false,
  }
}
export function normalizePreferences(value: unknown): WorkspacePreferences {
  const d = defaultPreferences()
  if (!value || typeof value !== 'object') return d
  const v = value as Partial<WorkspacePreferences>
  const zones = WEATHER_ZONES.map((z) => z.value).filter(
    (z) => Array.isArray(v.zones) && v.zones.includes(z),
  )
  return {
    date: v.date === 'today' ? 'today' : d.date,
    source: v.source === 'eia' ? 'eia' : d.source,
    granularity: v.granularity === 'daily' ? 'daily' : d.granularity,
    zones: zones.length ? zones : d.zones,
    autoRefresh: typeof v.autoRefresh === 'boolean' ? v.autoRefresh : d.autoRefresh,
    collapsed: typeof v.collapsed === 'boolean' ? v.collapsed : d.collapsed,
  }
}
let fallback: WorkspacePreferences | undefined
let storageFailed = false
export function readPreferences(): WorkspacePreferences {
  if (storageFailed && fallback) return fallback
  try {
    const raw = localStorage.getItem(key)
    return raw ? normalizePreferences(JSON.parse(raw)) : (fallback ?? defaultPreferences())
  } catch {
    return fallback ?? defaultPreferences()
  }
}
export function savePreferences(value: WorkspacePreferences): boolean {
  fallback = normalizePreferences(value)
  try {
    localStorage.setItem(key, JSON.stringify(fallback))
    storageFailed = false
    return true
  } catch {
    storageFailed = true
    return false
  }
}
export function preferredDate(today: string, yesterday: string): string {
  return readPreferences().date === 'today' ? today : yesterday
}
