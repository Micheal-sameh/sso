import { useTranslation } from 'react-i18next'

interface NewPasswordFieldsProps {
    password: string
    confirmation: string
    error?: string
    onPasswordChange: (value: string) => void
    onConfirmationChange: (value: string) => void
}

/** The "new password" and "confirm new password" inputs of the reset-password forms. */
export default function NewPasswordFields({ password, confirmation, error, onPasswordChange, onConfirmationChange }: NewPasswordFieldsProps) {
    const { t } = useTranslation('auth')

    return (
        <>
            <div className="mb-3">
                <label className="form-label" htmlFor="password">{t('resetPassword.newPassword')}</label>
                <input
                    id="password"
                    type="password"
                    className="form-control"
                    placeholder={t('placeholders.newPassword')}
                    value={password}
                    onChange={(e) => onPasswordChange(e.target.value)}
                    // eslint-disable-next-line jsx-a11y/no-autofocus -- single-purpose auth form; the field is the next step
                    autoFocus
                />
                {error && <div className="text-danger small mt-1">{error}</div>}
            </div>

            <div className="mb-4">
                <label className="form-label" htmlFor="password_confirmation">{t('resetPassword.confirmNewPassword')}</label>
                <input
                    id="password_confirmation"
                    type="password"
                    className="form-control"
                    placeholder={t('placeholders.confirmPassword')}
                    value={confirmation}
                    onChange={(e) => onConfirmationChange(e.target.value)}
                />
            </div>
        </>
    )
}
