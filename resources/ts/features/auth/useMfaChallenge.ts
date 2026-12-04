import { useEffect, useEffectEvent, useState } from 'react'
import type { FormEvent } from 'react'
import { useForm } from '@inertiajs/react'

export type MfaMode = 'totp' | 'recovery'

/** The login MFA challenge: code form, authenticator / recovery-code switch, and auto-submit. */
export function useMfaChallenge() {
    const [mode, setMode] = useState<MfaMode>('totp')
    const form = useForm<{ code: string }>({ code: '' })

    const autoSubmit = useEffectEvent(() => {
        if (!form.processing) form.post('/mfa')
    })

    // Auto-submit as soon as the 6th authenticator digit is entered (typed or pasted).
    useEffect(() => {
        if (mode === 'totp' && /^\d{6}$/.test(form.data.code)) autoSubmit()
    }, [form.data.code, mode])

    const submit = (e: FormEvent) => {
        e.preventDefault()
        form.post('/mfa')
    }

    const toggleMode = () => setMode((current) => (current === 'totp' ? 'recovery' : 'totp'))

    return { form, mode, toggleMode, submit }
}
