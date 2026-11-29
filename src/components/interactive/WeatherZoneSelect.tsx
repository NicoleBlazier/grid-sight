import { useId, useState } from 'react'
import { Button } from '../ui'
import { WEATHER_ZONES } from './weatherZones'
import type { WeatherZone } from './weatherZones'
export interface WeatherZoneSelectProps {
  value: readonly WeatherZone[]
  onChange: (value: WeatherZone[]) => void
  disabled?: boolean
  systemOnly?: boolean
}
export function WeatherZoneSelect({
  value,
  onChange,
  disabled,
  systemOnly,
}: WeatherZoneSelectProps) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<WeatherZone[]>([])
  const all = draft.length === WEATHER_ZONES.length
  const label = systemOnly
    ? 'System only'
    : value.length === 8
      ? 'All Zones'
      : value.length === 1
        ? WEATHER_ZONES.find((z) => z.value === value[0])?.label
        : `${value.length} zones selected`
  const close = () => {
    setOpen(false)
    document.getElementById(id)?.focus()
  }
  return (
    <div className="gs-field gs-filter">
      <label htmlFor={id}>Weather Zones</label>
      <button
        id={id}
        type="button"
        className="gs-filter-trigger"
        disabled={disabled || systemOnly}
        aria-expanded={open && !systemOnly}
        aria-controls={`${id}-panel`}
        onClick={() => {
          setDraft([...value])
          setOpen(!open)
        }}
      >
        {label}
        <span aria-hidden="true">⌄</span>
      </button>
      {systemOnly && <small className="gs-muted">EIA history is system-level only.</small>}
      {open && !systemOnly && (
        <div
          className="gs-filter-panel"
          id={`${id}-panel`}
          onKeyDown={(e) => {
            if (e.key === 'Escape') close()
          }}
        >
          <fieldset disabled={disabled}>
            <legend>Choose weather zones</legend>
            <label className="gs-check-row">
              <input
                type="checkbox"
                checked={all}
                ref={(node) => {
                  if (node) node.indeterminate = draft.length > 0 && !all
                }}
                onChange={() => setDraft(all ? [] : WEATHER_ZONES.map((z) => z.value))}
              />
              All Zones
            </label>
            {WEATHER_ZONES.map((z) => (
              <label className="gs-check-row" key={z.value}>
                <input
                  type="checkbox"
                  checked={draft.includes(z.value)}
                  onChange={(e) =>
                    setDraft((old) =>
                      e.target.checked ? [...old, z.value] : old.filter((v) => v !== z.value),
                    )
                  }
                />
                {z.label}
              </label>
            ))}
          </fieldset>
          <small aria-live="polite">{draft.length} of 8 selected</small>
          <div className="gs-filter-actions">
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button
              disabled={!draft.length || disabled}
              onClick={() => {
                onChange(WEATHER_ZONES.filter((z) => draft.includes(z.value)).map((z) => z.value))
                close()
              }}
            >
              Apply zones
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
