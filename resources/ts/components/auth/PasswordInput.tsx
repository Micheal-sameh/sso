import { useState } from 'react'
import { useTranslation } from 'react-i18next'

interface PasswordInputProps {
    id: string
    value: string
    onChange: (value: string) => void
    placeholder?: string
    autoComplete?: string
}

/** A password input with a lock icon and a show/hide toggle. */
export default function PasswordInput({ id, value, onChange, placeholder, autoComplete }: PasswordInputProps) {
    const { t } = useTranslation('auth')
    const [showPassword, setShowPassword] = useState(false)

    return (
        <div className="input-icon-field has-action">
            <i className="bi bi-lock input-icon" />
            <input
                id={id}
                type={showPassword ? 'text' : 'password'}
                className="form-control"
                placeholder={placeholder}
                autoComplete={autoComplete}
                value={value}
                onChange={(e) => onChange(e.target.value)}
            />
            <button
                type="button"
                className="input-action"
                aria-label={t('login.togglePasswordVisibility')}
                onClick={() => setShowPassword(!showPassword)}
            >
                <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`} />
            </button>
        </div>
    )
}
