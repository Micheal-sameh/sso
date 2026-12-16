import { usePage } from '@inertiajs/react'
import { ServerError } from '@laravel/passkeys'
import { usePasskeyRegister } from '@laravel/passkeys/react'
import { useState } from 'react'
import { sendJson } from '@/lib/sendJson'
import type { SharedProps } from '@/types'

/** HTTP 423 from EnsureRecentAuthentication: the session is too old to add a passkey without the password. */
const PASSWORD_REQUIRED = 423

/**
 * Adds a passkey, asking for the password first when the sign-in is not recent
 * (a hijacked old session must not be able to plant a passkey).
 */
export function usePasskeySetup(onAdded: () => void) {
    const { csrf_token } = usePage<SharedProps>().props
    const [needsPassword, setNeedsPassword] = useState(false)
    const [pendingName, setPendingName] = useState('')
    const [confirming, setConfirming] = useState(false)
    const { register, isLoading, error, isSupported } = usePasskeyRegister({
        onSuccess: () => {
            setNeedsPassword(false)
            onAdded()
        },
        onError: (e) => {
            if (e instanceof ServerError && e.status === PASSWORD_REQUIRED) {
                setNeedsPassword(true)
            }
        },
    })

    const start = (name: string) => {
        setPendingName(name)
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
        isSupported,
        cancelPasswordStep: () => setNeedsPassword(false),
    }
}
