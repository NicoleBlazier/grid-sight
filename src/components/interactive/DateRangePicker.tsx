import { useId, useState } from 'react'
import { Button } from '../ui'
export interface DateRange {
  start: string
  end: string
}
export interface DateRangePickerProps {
  value: DateRange
  onChange: (value: DateRange) => void
  min?: string
  max?: string
  disabled?: boolean
}
export function DateRangePicker({ value, onChange, min, max, disabled }: DateRangePickerProps) {
  const id = useId()
  const [draft, setDraft] = useState(value)
  const [open, setOpen] = useState(false)
  const valid =
    !!draft.start &&
    !!draft.end &&
    draft.start <= draft.end &&
    (!min || draft.start >= min) &&
    (!max || draft.end <= max)
  return (
    <div className="gs-field gs-filter">
      <label htmlFor={id}>Date range</label>
      <button
        type="button"
        id={id}
        className="gs-filter-trigger"
        disabled={disabled}
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={() => {
          setDraft(value)
          setOpen(!open)
        }}
      >
        {value.start === value.end ? value.start : `${value.start} – ${value.end}`}{' '}
        <span aria-hidden="true">⌄</span>
      </button>
      {open && (
        <div
          id={`${id}-panel`}
          className="gs-filter-panel"
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setOpen(false)
              document.getElementById(id)?.focus()
            }
          }}
        >
          <label htmlFor={`${id}-start`}>Start date</label>
          <input
            id={`${id}-start`}
            type="date"
            min={min}
            max={max}
            value={draft.start}
            onChange={(e) => setDraft({ ...draft, start: e.target.value })}
          />
          <label htmlFor={`${id}-end`}>End date</label>
          <input
            id={`${id}-end`}
            type="date"
            min={min}
            max={max}
            value={draft.end}
            onChange={(e) => setDraft({ ...draft, end: e.target.value })}
          />
          {!valid && <small className="gs-field-error">Choose a valid date range.</small>}
          <div className="gs-filter-actions">
            <Button
              variant="secondary"
              onClick={() => {
                setOpen(false)
                document.getElementById(id)?.focus()
              }}
            >
              Cancel
            </Button>
            <Button
              disabled={!valid || disabled}
              onClick={() => {
                onChange(draft)
                setOpen(false)
                document.getElementById(id)?.focus()
              }}
            >
              Apply
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
