import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { DemandPoint } from './chartTypes'
import { getVariance } from './chartUtils'
import { ChartTooltip } from './ChartTooltip'
import { ChartInspector } from './ChartInspector'
import { ReadingsTable } from './ReadingsTable'
export function VarianceChart({
  points,
  unit = 'MW',
  title = 'Demand variance',
}: {
  points: readonly DemandPoint[]
  unit?: string
  title?: string
}) {
  const data = points.map((p) => ({ ...p, variance: getVariance(p) }))
  return (
    <section className="gs-chart" aria-label={title}>
      <h3>{title}</h3>
      <p className="gs-chart-hint">Actual minus forecast ({unit})</p>
      {!data.some((p) => p.variance !== null) ? (
        <p role="status">No comparable readings available.</p>
      ) : (
        <>
          <div className="gs-chart-plot" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                accessibilityLayer={false}
                margin={{ top: 12, right: 16, left: 8, bottom: 8 }}
              >
                <CartesianGrid vertical={false} stroke="var(--color-chart-grid)" />
                <XAxis
                  dataKey="id"
                  tickFormatter={(id) => data.find((p) => p.id === id)?.label ?? String(id)}
                  minTickGap={28}
                  tick={{ fontSize: 12 }}
                />
                <YAxis width={76} tick={{ fontSize: 12 }} />
                <ReferenceLine y={0} stroke="var(--color-text-muted)" />
                <Tooltip
                  content={({ label }) => {
                    const point = data.find((p) => p.id === label)
                    return point ? <ChartTooltip point={point} unit={unit} varianceOnly /> : null
                  }}
                />
                <Bar
                  dataKey="variance"
                  fill="var(--color-chart-actual)"
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <ChartInspector points={points} unit={unit} varianceOnly />
        </>
      )}
      <ReadingsTable points={points} unit={unit} />
    </section>
  )
}
