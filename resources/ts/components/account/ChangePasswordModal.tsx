import type { FormEvent } from 'react'
import { useForm } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'

interface PasswordForm {
    current_password: string
    password: string
    password_confirmation: string
    code: string
}

interface ChangePasswordModalProps {
    /** Asks for an authentication code too when the user has MFA on. */
    mfaEnabled: boolean
    onClose: () => void
}

/** The change-password dialog. Its form starts empty each time it is opened. */
export default function ChangePasswordModal({ mfaEnabled, onClose }: ChangePasswordModalProps) {
    const { t } = useTranslation('account')
    const passwordForm = useForm<PasswordForm>({
        current_password: '',
        password: '',
        password_confirmation: '',
        code: '',
    })

    const submitPassword = (e: FormEvent) => {
        e.preventDefault()
        passwordForm.post('/account/password', {
            preserveScroll: true,
            onSuccess: () => {
                onClose()
                passwordForm.reset()
            },
        })
    }

    const closePasswordModal = () => {
        onClose()
        passwordForm.reset()
        passwordForm.clearErrors()
    }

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

                            <div className="mb-3">
                                <label className="form-label" htmlFor="current_password">{t('profile.currentPassword')}</label>
                                <input
                                    id="current_password"
                                    type="password"
                                    className="form-control"
                                    autoFocus
                                    value={passwordForm.data.current_password}
                                    onChange={(e) => passwordForm.setData('current_password', e.target.value)}
                                />
                                <FieldError error={passwordForm.errors.current_password} />
                            </div>

                            <div className="mb-3">
                                <label className="form-label" htmlFor="password">{t('profile.newPassword')}</label>
                                <input
                                    id="password"
                                    type="password"
                                    className="form-control"
                                    value={passwordForm.data.password}
                                    onChange={(e) => passwordForm.setData('password', e.target.value)}
                                />
                                <FieldError error={passwordForm.errors.password} />
                            </div>

                            <div className={mfaEnabled ? 'mb-3' : 'mb-1'}>
                                <label className="form-label" htmlFor="password_confirmation">{t('profile.confirmNewPassword')}</label>
                                <input
                                    id="password_confirmation"
                                    type="password"
                                    className="form-control"
                                    value={passwordForm.data.password_confirmation}
                                    onChange={(e) => passwordForm.setData('password_confirmation', e.target.value)}
                                />
                            </div>

                            {mfaEnabled && (
                                <div className="mb-1">
                                    <label className="form-label" htmlFor="code">{t('profile.authenticationCode')}</label>
                                    <p className="text-ava-muted text-tiny mb-2">{t('profile.authenticationCodeHint')}</p>
                                    <input
                                        id="code"
                                        type="text"
                                        inputMode="numeric"
                                        autoComplete="one-time-code"
                                        className="form-control"
                                        value={passwordForm.data.code}
                                        onChange={(e) => passwordForm.setData('code', e.target.value)}
                                    />
                                    <FieldError error={passwordForm.errors.code} />
                                </div>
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

function FieldError({ error }: { error?: string }) {
    return error ? <div className="text-danger small mt-1">{error}</div> : null
}
