import { useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'

interface PasskeyPasswordConfirmProps {
    busy: boolean
    /** Resolves to false when the password was wrong. */
    onConfirm: (password: string) => Promise<boolean>
    onCancel: () => void
}

/** Asks for the password before a passkey is added from an older session. */
export default function PasskeyPasswordConfirm({ busy, onConfirm, onCancel }: PasskeyPasswordConfirmProps) {
    const { t } = useTranslation('account')
    const [password, setPassword] = useState('')
    const [wrong, setWrong] = useState(false)

    const submit = async (e: FormEvent) => {
        e.preventDefault()
        setWrong(!(await onConfirm(password)))
    }

    return (
        <form onSubmit={submit} className="mt-3">
            <p className="small text-ava-muted mb-2">{t('passkeys.confirmPasswordHint')}</p>
            <input
                type="password"
                className="form-control mb-2"
                autoComplete="current-password"
                aria-label={t('passkeys.confirmPasswordLabel')}
                placeholder={t('passkeys.confirmPasswordLabel')}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
            />
            {wrong && <div className="text-danger small mb-2" role="alert">{t('passkeys.confirmPasswordWrong')}</div>}
            <div className="d-flex gap-2">
                <button type="submit" className="btn btn-primary flex-grow-1" disabled={busy || password === ''}>
                    {t('passkeys.confirmPasswordSubmit')}
                </button>
                <button type="button" className="btn btn-outline-primary" onClick={onCancel}>
                    {t('passkeyPrompt.notNow')}
                </button>
            </div>
        </form>
    )
}
