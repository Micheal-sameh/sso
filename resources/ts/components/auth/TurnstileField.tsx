import { usePage } from '@inertiajs/react'
import { useRef } from 'react'
import type { RefObject } from 'react'
import Turnstile from '@/components/shared/Turnstile'
import type { TurnstileHandle } from '@/components/shared/Turnstile'
import type { SharedProps } from '@/types'

export interface TurnstileState {
    siteKey: string | null
    ref: RefObject<TurnstileHandle | null>
    setToken: (token: string) => void
    /** True while Turnstile is enabled and has not handed out a token yet. */
    pending: boolean
    /**
     * A Turnstile token is single-use: the server consumes it on every attempt
     * (even one that failed for another reason), so a retry needs a fresh one.
     * Call this when a submission finishes.
     */
    reset: () => void
}

/** Wires a form's `cf-turnstile-response` field to the Turnstile widget. */
export function useTurnstile(token: string, setToken: (token: string) => void): TurnstileState {
    const { turnstile_site_key: siteKey } = usePage<SharedProps>().props
    const ref = useRef<TurnstileHandle>(null)

    return {
        siteKey,
        ref,
        setToken,
        pending: !!siteKey && !token,
        reset: () => {
            ref.current?.reset()
            setToken('')
        },
    }
}

interface TurnstileFieldProps {
    turnstile: TurnstileState
    error?: string
}

/** The Turnstile widget and its validation error; renders nothing when Turnstile is disabled. */
export default function TurnstileField({ turnstile, error }: TurnstileFieldProps) {
    if (!turnstile.siteKey) {
        return null
    }

    return (
        <div className="mb-3">
            <Turnstile
                ref={turnstile.ref}
                siteKey={turnstile.siteKey}
                onVerify={turnstile.setToken}
                onExpire={() => turnstile.setToken('')}
            />
            {error && <div className="text-danger small mt-1">{error}</div>}
        </div>
    )
}
