import type { ReactNode } from 'react'

interface SectionHeaderProps {
    title: ReactNode
    /** A button or link shown at the far end of the row. */
    action?: ReactNode
    className?: string
}

/** The title row above a section of a page: one heading style, with an optional action. */
export default function SectionHeader({ title, action, className = '' }: SectionHeaderProps) {
    return (
        <div className={`section-head ${className}`.trim()}>
            <h4 className="section-head-title">{title}</h4>
            {action}
        </div>
    )
}
