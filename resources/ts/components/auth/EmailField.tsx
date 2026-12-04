import { useTranslation } from 'react-i18next'

interface EmailFieldProps {
    label: string
    value: string
    error?: string
    onChange: (value: string) => void
    autoFocus?: boolean
}

/** Labelled email input with its validation error, for auth forms. */
export default function EmailField({ label, value, error, onChange, autoFocus }: EmailFieldProps) {
    const { t } = useTranslation('auth')

    return (
        <div className="mb-3">
            <label className="form-label" htmlFor="email">{label}</label>
            <input
                id="email"
                type="email"
                className="form-control"
                placeholder={t('placeholders.email')}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                // eslint-disable-next-line jsx-a11y/no-autofocus -- single-purpose auth form; the field is the next step
                autoFocus={autoFocus}
            />
            {error && <div className="text-danger small mt-1">{error}</div>}
        </div>
    )
}
