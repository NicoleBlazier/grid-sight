import { useState } from 'react'
import type { DemandPoint, DemandSeries } from './chartTypes'
import { ChartTooltip } from './ChartTooltip'
export function ChartInspector({
  points,
  unit,
  visible,
  varianceOnly,
}: {
  points: readonly DemandPoint[]
  unit: string
  visible?: Record<DemandSeries, boolean>
  varianceOnly?: boolean
}) {
  const [index, setIndex] = useState(0)
  const [pinned, setPinned] = useState(false)
  const [focused, setFocused] = useState(false)
  const current = Math.min(index, Math.max(0, points.length - 1))
  const point = points[current]
  if (!point) return null
  return (
    <div className="gs-chart-inspector">
      <button
        type="button"
        aria-pressed={pinned}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onClick={() => setPinned((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setPinned(false)
            setFocused(false)
          } else if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
            e.preventDefault()
            setFocused(true)
            setIndex(
              e.key === 'Home'
                ? 0
                : e.key === 'End'
                  ? points.length - 1
                  : Math.max(
                      0,
                      Math.min(points.length - 1, current + (e.key === 'ArrowRight' ? 1 : -1)),
                    ),
            )
          }
        }}
      >
        Inspect readings · {current + 1} of {points.length}
        {pinned ? ' · pinned' : ''}
      </button>
      <span className="gs-chart-hint">Arrow keys to browse, Enter to pin, Escape to dismiss.</span>
      {(focused || pinned) && (
        <div aria-live="polite">
          <ChartTooltip point={point} unit={unit} visible={visible} varianceOnly={varianceOnly} />
        </div>
      )}
    </div>
  )
}
