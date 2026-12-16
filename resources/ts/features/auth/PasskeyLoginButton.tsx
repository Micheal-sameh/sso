import { usePasskeyVerify } from '@laravel/passkeys/react'
import { useTranslation } from 'react-i18next'

interface PasskeyLoginButtonProps {
    /** Read when the passkey is used, so it reflects the "remember me" box at that moment. */
    remember: () => boolean
}

/**
 * "Sign in with passkey": Face ID / Touch ID / PIN instead of membership code,
 * password and authenticator code. Hidden where the browser has no WebAuthn.
 */
export default function PasskeyLoginButton({ remember }: PasskeyLoginButtonProps) {
    const { t } = useTranslation('auth')
    const { verify, isLoading, error, isSupported } = usePasskeyVerify({
        // Also offer saved passkeys in the membership-code field's autofill list.
        autofill: true,
        remember,
        onSuccess: (response) => {
            // Full navigation: the target is usually the OAuth consent screen of another app.
            window.location.assign(response.redirect ?? '/')
        },
    })

    if (!isSupported) {
        return null
    }

    return (
        <div className="mt-3">
            <div className="d-flex align-items-center gap-3 text-ava-muted text-tiny mb-3">
                <hr className="flex-grow-1 m-0" />
                {t('login.or')}
                <hr className="flex-grow-1 m-0" />
            </div>

            <button type="button" className="btn btn-outline-secondary w-100" onClick={() => verify()} disabled={isLoading}>
                <i className="bi bi-fingerprint me-2" />
                {isLoading ? t('login.passkeyChecking') : t('login.signInWithPasskey')}
            </button>

            {error && <div className="text-danger small mt-2" role="alert">{t('login.passkeyFailed')}</div>}
        </div>
    )
}
