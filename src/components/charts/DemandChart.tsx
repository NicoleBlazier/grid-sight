import { useState } from 'react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { DemandPoint, DemandSeries } from './chartTypes'
import { ChartLegend } from './ChartLegend'
import { ChartTooltip } from './ChartTooltip'
import { ChartInspector } from './ChartInspector'
import { demandDomain, axisNumber } from './chartUtils'
import { ReadingsTable } from './ReadingsTable'
export function DemandChart({
  points,
  unit = 'MW',
  title = 'Actual vs forecast demand',
}: {
  points: readonly DemandPoint[]
  unit?: string
  title?: string
}) {
  const [visible, setVisible] = useState({ actual: true, forecast: true })
  const toggle = (series: DemandSeries) => setVisible((v) => ({ ...v, [series]: !v[series] }))
  const data = [...points]
  return (
    <section className="gs-chart" aria-label={title}>
      <div className="gs-chart-heading">
        <h3>{title}</h3>
        <ChartLegend visible={visible} onToggle={toggle} />
      </div>
      {!data.length ? (
        <p role="status">No readings available.</p>
      ) : (
        <>
          <div className="gs-chart-plot" aria-hidden="true">
            <span className="gs-axis-unit">{unit}</span>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={data}
                accessibilityLayer={false}
                margin={{ top: 12, right: 16, left: 8, bottom: 8 }}
              >
                <CartesianGrid vertical={false} stroke="var(--color-chart-grid)" />
                <XAxis
                  dataKey="id"
                  tickFormatter={(id) => data.find((p) => p.id === id)?.label ?? String(id)}
                  minTickGap={28}
                  tick={{ fontSize: 12, fill: 'var(--color-text-muted)' }}
                />
                <YAxis
                  width={76}
                  domain={demandDomain(points)}
                  tickFormatter={axisNumber}
                  tick={{ fontSize: 12, fill: 'var(--color-text-muted)' }}
                />
                <Tooltip
                  content={({ label }) => {
                    const point = data.find((p) => p.id === label)
                    return point ? (
                      <ChartTooltip point={point} unit={unit} visible={visible} />
                    ) : null
                  }}
                />
                {visible.actual && (
                  <Line
                    type="linear"
                    dataKey="actual"
                    stroke="var(--color-chart-actual)"
                    strokeWidth={2.5}
                    dot={{ r: 2.5, fill: 'var(--color-chart-actual)' }}
                    connectNulls={false}
                    isAnimationActive={false}
                  />
                )}{' '}
                {visible.forecast && (
                  <Line
                    type="linear"
                    dataKey="forecast"
                    stroke="var(--color-chart-forecast)"
                    strokeWidth={2}
                    strokeDasharray="6 4"
                    dot={false}
                    connectNulls={false}
                    isAnimationActive={false}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
          <ChartInspector points={points} unit={unit} visible={visible} />
          <ReadingsTable points={points} unit={unit} />
        </>
      )}
    </section>
  )
}
