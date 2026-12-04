import type { ReactNode } from 'react'

interface DataTableProps {
    /** The header cells (`<th>` elements) of the single header row. */
    head: ReactNode
    /** The body rows (`<tr>` elements). */
    children: ReactNode
    /** Shown under the table, e.g. an empty state. */
    footer?: ReactNode
}

/** The desktop (md and up) table of an admin list; pages pair it with a card view for smaller screens. */
export default function DataTable({ head, children, footer }: DataTableProps) {
    return (
        <div className="ava-card d-none d-md-block">
            <div className="table-responsive">
                <table className="table mb-0">
                    <thead>
                        <tr>{head}</tr>
                    </thead>
                    <tbody>{children}</tbody>
                </table>
                {footer}
            </div>
        </div>
    )
}
