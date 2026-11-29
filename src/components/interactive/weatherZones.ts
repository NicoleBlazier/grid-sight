export const WEATHER_ZONES = [
  { value: 'coast', label: 'Coast' },
  { value: 'east', label: 'East' },
  { value: 'farWest', label: 'Far West' },
  { value: 'north', label: 'North' },
  { value: 'northCentral', label: 'North Central' },
  { value: 'southCentral', label: 'South Central' },
  { value: 'southern', label: 'Southern' },
  { value: 'west', label: 'West' },
] as const
export type WeatherZone = (typeof WEATHER_ZONES)[number]['value']
