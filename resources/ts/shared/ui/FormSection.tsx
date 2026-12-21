import type { ReactNode } from 'react'

interface FormSectionProps {
    title: string
    description?: string
    children: ReactNode
}

/** A titled card on a long form; its fields flow into two columns from md up (`.form-span` makes one full width). */
export default function FormSection({ title, description, children }: FormSectionProps) {
    return (
        <section className="ava-card form-section">
            <div className="form-section-head">
                <h2 className="form-section-title">{title}</h2>
                {description && <p className="form-section-desc">{description}</p>}
            </div>
            <div className="form-grid">{children}</div>
        </section>
    )
}
