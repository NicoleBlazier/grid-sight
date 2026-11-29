// Presentation only. Keep original API and CSV values unchanged.
const ct = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Chicago',
  dateStyle: 'medium',
  timeStyle: 'long',
})
const wall = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC',
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})
export function formatRetrieved(value: string | null | undefined): string {
  if (!value) return 'Unavailable'
  if (!/(Z|[+-]\d{2}:\d{2})$/i.test(value)) return value
  const date = new Date(value)
  return Number.isFinite(date.getTime()) ? ct.format(date) : value
}
// ERCOT publication is a Central wall-clock source label, not a UTC instant.
export function formatPublication(value: string | null | undefined): string {
  if (!value) return 'Unavailable'
  if (/(Z|[+-]\d{2}:\d{2})$/i.test(value)) return formatRetrieved(value)
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.\d+)?(?: \(CT source label\))?$/.exec(
    value,
  )
  if (!match) return value
  const date = new Date(match[1] + 'Z')
  return Number.isFinite(date.getTime()) ? `${wall.format(date)} CT` : value
}
export function formatSigned(value: number, digits = 1): string {
  const magnitude = Math.abs(value)
  const formatted = magnitude.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
  return `${Number(formatted.replace(/,/g, '')) === 0 ? '' : value < 0 ? '−' : '+'}${formatted}`
}
export function formatDemand(value: number, digits = 2): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
}
