import { router } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import { AuthHeading, AuthLogo, useMfaChallenge } from '@/features/auth'
import AuthLayout from '@/shared/layouts/AuthLayout'
import OtpInput from '@/shared/ui/OtpInput'

interface MfaProps {
    method: 'authenticator' | 'email'
    emailHint: string | null
}

export default function Mfa({ method, emailHint }: MfaProps) {
    const { t } = useTranslation('auth')
    const { form, mode, toggleMode, submit } = useMfaChallenge()
    const byEmail = method === 'email'
    const resend = () => router.post('/mfa/resend', {}, { preserveScroll: true })

    return (
        <AuthLayout>
            <AuthLogo className="mb-3" />
            <button type="button" className="back-link" onClick={() => router.visit('/login')}>
                <i className="bi bi-arrow-left" />
                {t('mfa.returnToSignIn')}
            </button>
            <div className="text-center">
                <div className="security-icon">
                    <i className="bi bi-fingerprint" />
                </div>
            </div>
            <AuthHeading
                title={t('mfa.title')}
                subtitle={byEmail ? t('mfa.emailDescription', { email: emailHint }) : mode === 'totp' ? t('mfa.totpDescription') : t('mfa.recoveryDescription')}
            />

            <form onSubmit={submit}>
                {mode === 'totp' ? (
                    <div className="mb-3">
                        <OtpInput value={form.data.code} onChange={(code) => form.setData('code', code)} autoFocus />
                    </div>
                ) : (
                    <input
                        className="form-control mb-3"
                        placeholder={t('mfa.recoveryCodePlaceholder')}
                        maxLength={9}
                        autoFocus
                        value={form.data.code}
                        onChange={(e) => form.setData('code', e.target.value)}
                    />
                )}
                {form.errors.code && <div className="text-danger small mb-3">{form.errors.code}</div>}

                {/* Authenticator codes submit by themselves; only recovery codes (no fixed length) need the button. */}
                {mode === 'recovery' && (
                    <button type="submit" className="btn btn-primary w-100 mb-3 d-flex align-items-center justify-content-center gap-2" disabled={form.processing}>
                        {t('mfa.verifyCode')}
                        <i className="bi bi-arrow-right" />
                    </button>
                )}
            </form>

            <div className="text-center">
                {byEmail ? (
                    <button type="button" className="btn btn-link text-ava-secondary text-decoration-none small" onClick={resend}>
                        <i className="bi bi-envelope me-1" />
                        {t('mfa.resendCode')}
                    </button>
                ) : (
                    <button
                        type="button"
                        className="btn btn-link text-ava-secondary text-decoration-none small"
                        onClick={toggleMode}
                    >
                        <i className={`bi ${mode === 'totp' ? 'bi-key' : 'bi-shield-lock'} me-1`} />
                        {mode === 'totp' ? t('mfa.useRecoveryCodeInstead') : t('mfa.useAuthenticatorInstead')}
                    </button>
                )}
            </div>

            <div className="text-center mt-3 pt-3 border-top">
                <span className="text-ava-muted small">
                    <i className="bi bi-info-circle me-1" />
                    {t('mfa.needHelp')}
                </span>{' '}
                <button
                    type="button"
                    className="btn btn-link text-ava-secondary text-decoration-none small p-0"
                    onClick={() => router.visit('/login')}
                >
                    {t('mfa.returnToSignIn')}
                </button>
            </div>
        </AuthLayout>
    )
}
