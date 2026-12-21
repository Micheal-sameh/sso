import { useId } from 'react'
import type { CSSProperties, ReactNode } from 'react'

export interface SegmentedOption {
    value: string
    label: string
    /** Bootstrap icon class, e.g. `bi-person`. */
    icon?: string
    disabled?: boolean
}

interface SegmentedFieldProps {
    legend: ReactNode
    options: SegmentedOption[]
    value: string
    onChange: (value: string) => void
    disabled?: boolean
    /** Muted hint under the control. */
    help?: ReactNode
    error?: string
    className?: string
}

/** A short single choice shown as one pill bar (radio inputs underneath, so the keyboard and screen readers work as for any radio group). */
export default function SegmentedField({ legend, options, value, onChange, disabled = false, help, error, className = 'mb-3' }: SegmentedFieldProps) {
    const name = useId()

    return (
        <fieldset className={className} disabled={disabled}>
            <legend className="form-label">{legend}</legend>
            <div className="segmented" style={{ '--cols': options.length } as CSSProperties}>
                {options.map((option) => (
                    <label key={option.value} className="segmented-option">
                        <input
                            type="radio"
                            name={name}
                            className="visually-hidden"
                            checked={value === option.value}
                            disabled={option.disabled}
                            onChange={() => onChange(option.value)}
                        />
                        {option.icon && <i className={`bi ${option.icon}`} aria-hidden="true" />}
                        <span>{option.label}</span>
                    </label>
                ))}
            </div>
            {help && <div className="form-text">{help}</div>}
            {error && <div className="text-danger small mt-1">{error}</div>}
        </fieldset>
    )
}
