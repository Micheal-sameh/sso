import type { ReactNode } from 'react'

interface RecordCardRowProps {
    label: ReactNode
    children: ReactNode
}

/** One label/value line in a mobile record card. */
export default function RecordCardRow({ label, children }: RecordCardRowProps) {
    return (
        <div className="record-card-row">
            <span className="record-card-label">{label}</span>
            {children}
        </div>
    )
}
