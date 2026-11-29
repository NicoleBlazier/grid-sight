export interface SkeletonProps {
  lines?: number
  label?: string
}
export function Skeleton({ lines = 3, label = 'Loading readings…' }: SkeletonProps) {
  return (
    <div className="gs-skeleton" role="status">
      <span className="gs-muted">{label}</span>
      <div aria-hidden="true" className="gs-skeleton-lines">
        {Array.from({ length: Math.max(1, Math.min(20, Math.floor(lines))) }, (_, i) => (
          <span key={i} />
        ))}
      </div>
    </div>
  )
}
