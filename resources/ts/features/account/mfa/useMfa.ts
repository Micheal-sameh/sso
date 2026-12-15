import { useState } from 'react'
import type { FormEvent } from 'react'
import { router, useForm } from '@inertiajs/react'

/** Two-step enable flow: start setup (step 1) to get a QR code, then confirm a code (step 2). */
export function useMfaSetup(qrCodeSvg: string | undefined, secret: string | undefined) {
    const [step, setStep] = useState<1 | 2>(qrCodeSvg ? 2 : 1)
    const confirmForm = useForm({ code: '' })

    const startSetup = () => {
        router.post('/account/mfa/enable', {}, { onSuccess: () => setStep(2) })
    }

    const confirmEnable = (e?: FormEvent) => {
        e?.preventDefault()
        confirmForm.post('/account/mfa/confirm')
    }

    const copySecret = () => {
        if (secret) {
            navigator.clipboard.writeText(secret)
        }
    }

    return { step, startSetup, confirmForm, confirmEnable, copySecret }
}

export type MfaSetup = ReturnType<typeof useMfaSetup>

export function useMfaDisable() {
    const disableForm = useForm({ code: '' })

    const disable = (e?: FormEvent) => {
        e?.preventDefault()
        disableForm.post('/account/mfa/disable')
    }

    return { disableForm, disable }
}

/** Recovery codes stay blurred until revealed. */
export function useRecoveryCodes() {
    const [revealed, setRevealed] = useState(false)

    const toggleRevealed = () => setRevealed(!revealed)

    const regenerate = () => {
        router.post('/account/mfa/regenerate')
    }

    return { revealed, toggleRevealed, regenerate }
}

export type RecoveryCodesState = ReturnType<typeof useRecoveryCodes>
