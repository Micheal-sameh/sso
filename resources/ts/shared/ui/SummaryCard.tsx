import type { ReactNode } from 'react'

interface SummaryCardProps {
    children: ReactNode
    /** Extra classes for the padded body, e.g. to lay out a trailing action. */
    bodyClassName?: string
}

/** The accented card at the top of an admin detail page (name, count chip, actions). */
export default function SummaryCard({ children, bodyClassName = '' }: SummaryCardProps) {
    return (
        <div className="ava-card mb-4">
            <div className="card-accent card-accent-primary" />
            <div className={`p-4 ${bodyClassName}`.trim()}>{children}</div>
        </div>
    )
}
