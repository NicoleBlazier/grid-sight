import type { ReactNode } from 'react'
import { Card } from './Card'
import { Badge } from './Badge'

export interface MetricCardProps {
  label: string
  value: ReactNode
  detail?: ReactNode
  state?: 'ready' | 'loading' | 'empty' | 'error' | 'stale' | 'unavailable'
  lastSuccess?: string
}

export function MetricCard({
  label,
  value,
  detail,
  state = 'ready',
  lastSuccess,
}: MetricCardProps) {
  const messages = {
    ready: '',
    loading: 'Loading hourly demand…',
    empty: 'No data for this period.',
    error: 'Data source unavailable.',
    stale: 'Stale data',
    unavailable: 'Not reported',
  }
  const visible = state === 'ready' || state === 'stale'
  return (
    <Card className="gs-metric" aria-busy={state === 'loading'}>
      <h2 className="gs-metric-label">{label}</h2>
      <p className="gs-metric-value">{visible ? (value ?? '—') : '—'}</p>
      {state === 'stale' && <Badge tone="neutral">Stale</Badge>}
      <div className="gs-muted" role="status">
        {state !== 'ready' && (
          <p>
            {messages[state]}
            {state === 'stale' && lastSuccess ? ` · Last success ${lastSuccess}` : ''}
          </p>
        )}
        {visible && detail && <p>{detail}</p>}
      </div>
    </Card>
  )
}
