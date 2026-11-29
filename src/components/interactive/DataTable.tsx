
import type { ReactNode } from 'react'

export type SortDirection = 'asc' | 'desc'

export interface TableSort {
 key: string
 direction: SortDirection
}

export interface TableColumn<T> {
 key: string
 label: string
 render: (row: T) => ReactNode
 sortValue?: (row: T) => string | number | null
 numeric?: boolean
}

export interface DataTableProps<T> {
 rows: readonly T[]
 columns: readonly TableColumn<T>[]
 rowKey: (row: T) => string
 caption: string
 sort?: TableSort
 onSortChange?: (sort: TableSort) => void
 loading?: boolean
 emptyMessage?: string
 errorMessage?: string
 onRetry?: () => void
 onRowSelect?: (row: T) => void
 rowActionLabel?: (row: T) => string
}

export function DataTable<T>({
                              rows,
                              columns,
                              rowKey,
                              caption,
                              sort,
                              onSortChange,
                              loading,
                              emptyMessage = 'No readings match the current filters.',
                              errorMessage,
                              onRetry,
                              onRowSelect,
                              rowActionLabel
                             }: DataTableProps<T>) {
 const count = columns.length + (onRowSelect ? 1 : 0)

 return (
     <div
         className="gs-table-scroll"
         role="region"
         aria-label={caption}
         tabIndex={0}
     >
      <table
          className="gs-data-table"
          aria-busy={loading || undefined}
      >
       <caption>{caption}</caption>

       <thead>
       <tr>
        {columns.map(column => (
            <th
                key={column.key}
                scope="col"
                className={
                 column.numeric
                     ? 'gs-number-cell'
                     : undefined
                }
                aria-sort={
                 sort?.key === column.key
                     ? sort.direction === 'asc'
                         ? 'ascending'
                         : 'descending'
                     : undefined
                }
            >
             {column.sortValue && onSortChange ? (
                 <button
                     type="button"
                     onClick={() =>
                         onSortChange({
                          key: column.key,
                          direction:
                              sort?.key === column.key &&
                              sort.direction === 'asc'
                                  ? 'desc'
                                  : 'asc'
                         })
                     }
                 >
                  {column.label}{' '}
                  <span aria-hidden="true">
                                            {sort?.key === column.key
                                                ? sort.direction === 'asc'
                                                    ? '↑'
                                                    : '↓'
                                                : '↕'}
                                        </span>
                 </button>
             ) : (
                 column.label
             )}
            </th>
        ))}

        {onRowSelect && (
            <th scope="col">Details</th>
        )}
       </tr>
       </thead>

       <tbody>
       {loading || errorMessage || !rows.length ? (
           <tr>
            <td colSpan={count}>
             <div
                 className="gs-table-message"
                 role={errorMessage ? 'alert' : 'status'}
             >
              {loading
                  ? 'Loading readings…'
                  : errorMessage || emptyMessage}

              {!loading && errorMessage && onRetry && (
                  <button
                      type="button"
                      onClick={onRetry}
                  >
                   Retry
                  </button>
              )}
             </div>
            </td>
           </tr>
       ) : (
           rows.map(row => (
               <tr key={rowKey(row)}>
                {columns.map(column => (
                    <td
                        key={column.key}
                        className={
                         column.numeric
                             ? 'gs-number-cell'
                             : undefined
                        }
                    >
                     {column.render(row)}
                    </td>
                ))}

                {onRowSelect && (
                    <td>
                     <button
                         type="button"
                         className="gs-row-action"
                         onClick={() => onRowSelect(row)}
                     >
                      {rowActionLabel?.(row) ??
                          'View details'}{' '}
                      <span aria-hidden="true">→</span>
                     </button>
                    </td>
                )}
               </tr>
           ))
       )}
       </tbody>
      </table>
     </div>
 )
}
