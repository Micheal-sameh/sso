import { usePage } from '@inertiajs/react'
import { InvalidDomainError, NotSupportedError, PasskeyExistsError, ServerError, UserCancelledError } from '@laravel/passkeys'
import { usePasskeyRegister } from '@laravel/passkeys/react'
import { useState } from 'react'
import { sendJson } from '@/lib/sendJson'
import type { SharedProps } from '@/types'

/** HTTP 423 from EnsureRecentAuthentication: the session is too old to add a passkey without the password. */
const PASSWORD_REQUIRED = 423

/** Translation key (under account:passkeys) naming why adding a passkey failed. */
export type PasskeyFailure = 'failed' | 'invalidDomain' | 'exists' | 'unsupported' | 'expired' | 'tooManyAttempts'

function failureFor(e: unknown): PasskeyFailure | null {
    if (e instanceof UserCancelledError) return null // the user dismissed the sheet: nothing went wrong
    if (e instanceof InvalidDomainError) return 'invalidDomain'
    if (e instanceof PasskeyExistsError) return 'exists'
    if (e instanceof NotSupportedError) return 'unsupported'
    if (e instanceof ServerError && (e.status === 419 || e.status === 401)) return 'expired'
    if (e instanceof ServerError && e.status === 429) return 'tooManyAttempts'

    return 'failed'
}

/**
 * Adds a passkey, asking for the password first when the sign-in is not recent
 * (a hijacked old session must not be able to plant a passkey).
 */
export function usePasskeySetup(onAdded: () => void) {
    const { csrf_token } = usePage<SharedProps>().props
    const [needsPassword, setNeedsPassword] = useState(false)
    const [pendingName, setPendingName] = useState('')
    const [confirming, setConfirming] = useState(false)
    const [failure, setFailure] = useState<PasskeyFailure | null>(null)
    const { register, isLoading, error, isSupported } = usePasskeyRegister({
        onSuccess: () => {
            setFailure(null)
            setNeedsPassword(false)
            onAdded()
        },
        onError: (e) => {
            if (e instanceof ServerError && e.status === PASSWORD_REQUIRED) {
                setNeedsPassword(true)

                return
            }
            setFailure(failureFor(e))
        },
    })

    const start = (name: string) => {
        setPendingName(name)
        setFailure(null)
        void register(name)
    }

    /** Checks the password, then carries on registering. Resolves to false when it was wrong. */
    const confirmPassword = async (password: string): Promise<boolean> => {
        setConfirming(true)
        const result = await sendJson('POST', '/account/passkeys/confirm-password', csrf_token, { password })
        setConfirming(false)

        if (!result.ok) {
            return false
        }

        setNeedsPassword(false)
        void register(pendingName)

        return true
    }

    return {
        start,
        confirmPassword,
        needsPassword,
        busy: isLoading || confirming,
        // The 423 is a prompt, not a failure.
        failed: error !== null && !needsPassword,
        // Which message to show; null when nothing failed or the user just cancelled.
        failure: error !== null && !needsPassword ? failure : null,
        isSupported,
        cancelPasswordStep: () => setNeedsPassword(false),
    }
}
