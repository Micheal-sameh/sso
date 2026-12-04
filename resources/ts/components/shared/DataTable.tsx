import type { ReactNode } from 'react'

interface DataTableProps {
    /** The header labels, one per column; an empty actions column is added after them. */
    columns: string[]
    /** An extra header cell before the labels, e.g. a select-all checkbox. */
    leadingHead?: ReactNode
    /** The body rows (`<tr>` elements). */
    children: ReactNode
    /** Shown under the table, e.g. an empty state. */
    footer?: ReactNode
}

/** The desktop (md and up) table of an admin list; pages pair it with a card view for smaller screens. */
export default function DataTable({ columns, leadingHead, children, footer }: DataTableProps) {
    return (
        <div className="ava-card d-none d-md-block">
            <div className="table-responsive">
                <table className="table mb-0">
                    <thead>
                        <tr>
                            {leadingHead}
                            {columns.map((label) => (
                                <th key={label}>{label}</th>
                            ))}
                            <th />
                        </tr>
                    </thead>
                    <tbody>{children}</tbody>
                </table>
                {footer}
            </div>
        </div>
    )
}
