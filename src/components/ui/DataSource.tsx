import { formatPublication, formatRetrieved } from '../../data/live/displayFormat'
import { Badge } from './Badge'
export interface DataSourceProps {
  source: string
  updated?: string
  publication?: string
  delivery?: string
  sample?: boolean
  stale?: boolean
}
export function DataSource({
  source,
  updated,
  publication,
  delivery,
  sample = false,
  stale = false,
}: DataSourceProps) {
  return (
    <div className="gs-source">
      <p className="gs-source-heading">Data source</p>
      <p>
        {source} {sample && <Badge tone="accent">Sample data</Badge>}{' '}
        {stale && <Badge>Stale</Badge>}
      </p>
      {updated && (
        <p>
          {stale ? 'Last successful retrieval' : 'Last retrieved'}: {formatRetrieved(updated)}
        </p>
      )}
      {publication && <p>Forecast published: {formatPublication(publication)}</p>}
      {delivery && <p>Delivery hour: {delivery}</p>}
      <p>All times CT (CST/CDT)</p>
    </div>
  )
}
