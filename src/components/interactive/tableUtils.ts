
import type { TableColumn, TableSort } from './DataTable'

export function sortRows<T>(
    rows: readonly T[],
    columns: readonly TableColumn<T>[],
    sort?: TableSort
): T[] {
    const getter = columns.find(
        column => column.key === sort?.key
    )?.sortValue

    if (!getter || !sort) return [...rows]

    return [...rows].sort((a, b) => {
        const x = getter(a)
        const y = getter(b)

        if (x == null) return y == null ? 0 : 1
        if (y == null) return -1

        const order =
            typeof x === 'number' && typeof y === 'number'
                ? x - y
                : String(x).localeCompare(String(y), undefined, {
                    numeric: true
                })

        return sort.direction === 'asc' ? order : -order
    })
}
