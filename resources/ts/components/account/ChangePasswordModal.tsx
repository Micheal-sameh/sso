import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useChangePasswordForm } from '@/components/account/useChangePasswordForm'
import FormField from '@/components/shared/FormField'

interface ChangePasswordModalProps {
    /** Asks for an authentication code too when the user has MFA on. */
    mfaEnabled: boolean
    onClose: () => void
}

/** The change-password dialog. Its form starts empty each time it is opened. */
export default function ChangePasswordModal({ mfaEnabled, onClose }: ChangePasswordModalProps) {
    const { t } = useTranslation('account')
    const { form: passwordForm, submit: submitPassword, close: closePasswordModal } = useChangePasswordForm(onClose)
    const currentPasswordRef = useRef<HTMLInputElement>(null)

    // Move focus into the dialog when it opens.
    useEffect(() => {
        currentPasswordRef.current?.focus()
    }, [])

    return (
        <div className="modal d-block modal-backdrop-custom" tabIndex={-1}>
            <div className="modal-dialog modal-dialog-centered">
                <div className="modal-content">
                    <form onSubmit={submitPassword}>
                        <div className="modal-header">
                            <h5 className="modal-title">{t('profile.changePassword')}</h5>
                            <button type="button" className="btn-close" aria-label={t('profile.close')} onClick={closePasswordModal} />
                        </div>
                        <div className="modal-body">
                            <p className="text-ava-muted text-tiny mb-3">{t('profile.strongPasswordHint')}</p>

                            <FormField label={t('profile.currentPassword')} htmlFor="current_password" error={passwordForm.errors.current_password}>
                                <input
                                    id="current_password"
                                    type="password"
                                    className="form-control"
                                    ref={currentPasswordRef}
                                    value={passwordForm.data.current_password}
                                    onChange={(e) => passwordForm.setData('current_password', e.target.value)}
                                />
                            </FormField>

                            <FormField label={t('profile.newPassword')} htmlFor="password" error={passwordForm.errors.password}>
                                <input
                                    id="password"
                                    type="password"
                                    className="form-control"
                                    value={passwordForm.data.password}
                                    onChange={(e) => passwordForm.setData('password', e.target.value)}
                                />
                            </FormField>

                            <FormField label={t('profile.confirmNewPassword')} htmlFor="password_confirmation" className={mfaEnabled ? 'mb-3' : 'mb-1'}>
                                <input
                                    id="password_confirmation"
                                    type="password"
                                    className="form-control"
                                    value={passwordForm.data.password_confirmation}
                                    onChange={(e) => passwordForm.setData('password_confirmation', e.target.value)}
                                />
                            </FormField>

                            {mfaEnabled && (
                                <MfaCodeField
                                    value={passwordForm.data.code}
                                    error={passwordForm.errors.code}
                                    onChange={(value) => passwordForm.setData('code', value)}
                                />
                            )}
                        </div>
                        <div className="modal-footer">
                            <button type="button" className="btn btn-outline-primary" onClick={closePasswordModal}>
                                {t('common:actions.cancel')}
                            </button>
                            <button type="submit" className="btn btn-primary" disabled={passwordForm.processing}>
                                <i className="bi bi-shield-lock me-1" />
                                {t('profile.updatePassword')}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    )
}

interface MfaCodeFieldProps {
    value: string
    error?: string
    onChange: (value: string) => void
}

/** The authenticator code input, with its hint between the label and the input. */
function MfaCodeField({ value, error, onChange }: MfaCodeFieldProps) {
    const { t } = useTranslation('account')

    return (
        <div className="mb-1">
            <label className="form-label" htmlFor="code">{t('profile.authenticationCode')}</label>
            <p className="text-ava-muted text-tiny mb-2">{t('profile.authenticationCodeHint')}</p>
            <input
                id="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                className="form-control"
                value={value}
                onChange={(e) => onChange(e.target.value)}
            />
            {error && <div className="text-danger small mt-1">{error}</div>}
        </div>
    )
}
