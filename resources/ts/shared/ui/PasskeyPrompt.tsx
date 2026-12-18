import { router, usePage } from '@inertiajs/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import PasskeyPasswordConfirm from '@/features/account/PasskeyPasswordConfirm'
import { defaultPasskeyName } from '@/lib/passkeys'
import { sendJson } from '@/lib/sendJson'
import { usePasskeySetup } from '@/lib/usePasskeySetup'
import type { SharedProps } from '@/types'

/** Pages where the popup would get in the way: the Security page has its own Passkeys card, and consent is a decision to make first. */
const QUIET_PAGES = ['/account/mfa', '/oauth/authorize']

/**
 * Offers signed-in users who have no passkey yet a one-tap setup, so the next
 * sign-in (in this or any other installed app) is just Face ID. Shown by the
 * layouts; the server decides via the shared passkey_prompt flag, and keeps
 * the "Not now" / "Don't ask again" choice per user, across all their apps.
 */
export default function PasskeyPrompt() {
    const { t } = useTranslation('account')
    const { props, url } = usePage<SharedProps>()
    const [closed, setClosed] = useState(false)
    const [added, setAdded] = useState(false)
    const setup = usePasskeySetup(() => {
        setAdded(true)
        router.reload({ only: ['passkey_prompt'] })
    })

    const quiet = QUIET_PAGES.some((page) => (url ?? '').startsWith(page))

    if ((!props.passkey_prompt && !added) || closed || !setup.isSupported || quiet) {
        return null
    }

    const close = (forever = false) => {
        if (!added) void sendJson('POST', '/account/passkeys/prompt/dismiss', props.csrf_token, { forever })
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
                        {setup.failure && <div className="text-danger small mt-3" role="alert">{t(`passkeys.${setup.failure}`)}</div>}
                        {setup.needsPassword && (
                            <div className="text-start">
                                <PasskeyPasswordConfirm busy={setup.busy} onConfirm={setup.confirmPassword} onCancel={() => close()} />
                            </div>
                        )}
                    </div>

                    {!setup.needsPassword && (
                        <div className="modal-footer flex-column align-items-stretch gap-2">
                            {added ? (
                                <button type="button" className="btn btn-primary" onClick={() => close()}>
                                    {t('passkeyPrompt.done')}
                                </button>
                            ) : (
                                <>
                                    <button type="button" className="btn btn-primary" disabled={setup.busy} onClick={() => setup.start(defaultPasskeyName())}>
                                        <i className="bi bi-fingerprint me-2" />
                                        {setup.busy ? t('passkeys.adding') : t('passkeyPrompt.setUp')}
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
                    )}
                </div>
            </div>
        </div>
    )
}
