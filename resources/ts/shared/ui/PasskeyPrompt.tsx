import { router, usePage } from '@inertiajs/react'
import { usePasskeyRegister } from '@laravel/passkeys/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { defaultPasskeyName, isPasskeyPromptSnoozed, snoozePasskeyPrompt } from '@/lib/passkeys'
import type { SharedProps } from '@/types'

/**
 * Offers signed-in users who have no passkey yet a one-tap setup, so the next
 * sign-in (in this or any other installed app) is just Face ID. Shown by the
 * layouts; the server decides via the shared `passkey_prompt` flag.
 */
export default function PasskeyPrompt() {
    const { t } = useTranslation('account')
    const { props, url } = usePage<SharedProps>()
    const [closed, setClosed] = useState(() => isPasskeyPromptSnoozed())
    const [added, setAdded] = useState(false)
    const { register, isLoading, error, isSupported } = usePasskeyRegister({
        onSuccess: () => {
            setAdded(true)
            router.reload({ only: ['passkey_prompt'] })
        },
    })

    // The Security page has its own Passkeys card right there.
    const onSecurityPage = (url ?? '').startsWith('/account/mfa')

    if ((!props.passkey_prompt && !added) || closed || !isSupported || onSecurityPage) {
        return null
    }

    const close = (forever = false) => {
        if (!added) snoozePasskeyPrompt(forever)
        setClosed(true)
    }

    return (
        <div className="modal d-block modal-backdrop-custom" tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="passkey-prompt-title">
            <div className="modal-dialog modal-dialog-centered">
                <div className="modal-content">
                    <div className="modal-body pt-4 text-center">
                        <div className="confirm-icon mx-auto mb-3">
                            <i className={`bi ${added ? 'bi-check-lg' : 'bi-fingerprint'}`} />
                        </div>
                        <h5 id="passkey-prompt-title" className="mb-2">
                            {added ? t('passkeyPrompt.addedTitle') : t('passkeyPrompt.title')}
                        </h5>
                        <p className="text-ava-muted mb-0">{added ? t('passkeyPrompt.addedBody') : t('passkeyPrompt.body')}</p>
                        {error && <div className="text-danger small mt-3" role="alert">{t('passkeys.failed')}</div>}
                    </div>

                    <div className="modal-footer flex-column align-items-stretch gap-2">
                        {added ? (
                            <button type="button" className="btn btn-primary" onClick={() => close()}>
                                {t('passkeyPrompt.done')}
                            </button>
                        ) : (
                            <>
                                <button type="button" className="btn btn-primary" disabled={isLoading} onClick={() => register(defaultPasskeyName())}>
                                    <i className="bi bi-fingerprint me-2" />
                                    {isLoading ? t('passkeys.adding') : t('passkeyPrompt.setUp')}
                                </button>
                                <button type="button" className="btn btn-outline-primary" onClick={() => close()}>
                                    {t('passkeyPrompt.notNow')}
                                </button>
                                <button type="button" className="btn btn-link text-ava-muted btn-sm" onClick={() => close(true)}>
                                    {t('passkeyPrompt.never')}
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
