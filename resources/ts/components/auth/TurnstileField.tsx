import { usePage } from '@inertiajs/react'
import { useState } from 'react'
import Turnstile from '@/components/shared/Turnstile'
import type { TurnstileHandle } from '@/components/shared/Turnstile'
import type { SharedProps } from '@/types'

export interface TurnstileState {
    siteKey: string | null
    /** Callback ref for the widget; the hook keeps the handle to reset it. */
    widgetRef: (handle: TurnstileHandle | null) => void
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
    // Held in state (set through a callback ref) rather than a ref object, so that
    // passing this state around during render never reads a ref.
    const [widget, setWidget] = useState<TurnstileHandle | null>(null)

    return {
        siteKey,
        widgetRef: setWidget,
        setToken,
        pending: !!siteKey && !token,
        reset: () => {
            widget?.reset()
            setToken('')
        },
    }
}

interface TurnstileFieldProps {
    turnstile: TurnstileState
    error?: string
}

/** The Turnstile widget and its validation error; renders nothing when Turnstile is disabled. */
export default function TurnstileField({ turnstile: { siteKey, widgetRef, setToken }, error }: TurnstileFieldProps) {
    if (!siteKey) {
        return null
    }

    return (
        <div className="mb-3">
            <Turnstile ref={widgetRef} siteKey={siteKey} onVerify={setToken} onExpire={() => setToken('')} />
            {error && <div className="text-danger small mt-1">{error}</div>}
        </div>
    )
}
