import type { ReactNode } from 'react'

interface FormFieldProps {
    label: ReactNode
    /** The id of the control, so clicking the label focuses it. */
    htmlFor?: string
    error?: string
    /** Muted hint shown under the control. */
    help?: ReactNode
    className?: string
    children: ReactNode
}

/** A labelled form control with its help text and validation error underneath. */
export default function FormField(props: FormFieldProps) {
    const { label, htmlFor, error, help, className = 'mb-3', children } = props

    return (
        <div className={className}>
            <label className="form-label" htmlFor={htmlFor}>
                {label}
            </label>
            {children}
            {help && <div className="form-text">{help}</div>}
            {error && <div className="text-danger small mt-1">{error}</div>}
        </div>
    )
}
