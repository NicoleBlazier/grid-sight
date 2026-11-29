import { Button } from '../ui'
export interface PaginationProps {
  page: number
  pageSize: number
  total: number
  onChange: (page: number) => void
  disabled?: boolean
}
export function Pagination({ page, pageSize, total, onChange, disabled }: PaginationProps) {
  const pages = Math.max(1, Math.ceil(total / Math.max(1, pageSize)))
  const current = Math.min(pages, Math.max(1, page))
  const start = total ? (current - 1) * pageSize + 1 : 0
  const end = Math.min(current * pageSize, total)
  const numbers = Array.from(
    new Set([1, current - 1, current, current + 1, pages].filter((p) => p >= 1 && p <= pages)),
  ).sort((a, b) => a - b)
  return (
    <nav className="gs-pagination" aria-label="Table pagination">
      <span className="gs-muted" aria-live="polite">
        Showing {start === end ? start : `${start}–${end}`} of {total}{' '}
        {total === 1 ? 'reading' : 'readings'}
      </span>
      {pages > 1 && (
        <div className="gs-pagination-actions">
          <Button
            variant="secondary"
            disabled={disabled || current === 1}
            onClick={() => onChange(current - 1)}
          >
            Previous
          </Button>
          {numbers.map((p, i) => (
            <span className="gs-page-item" key={p}>
              {i > 0 && p - numbers[i - 1] > 1 && <span aria-hidden="true">…</span>}
              <button
                type="button"
                className="gs-page-number"
                aria-label={`Page ${p}`}
                aria-current={p === current ? 'page' : undefined}
                disabled={disabled}
                onClick={() => onChange(p)}
              >
                {p}
              </button>
            </span>
          ))}
          <Button
            variant="secondary"
            disabled={disabled || current === pages}
            onClick={() => onChange(current + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </nav>
  )
}
