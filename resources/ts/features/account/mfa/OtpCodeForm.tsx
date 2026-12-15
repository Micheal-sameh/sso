import { useEffect, useEffectEvent } from 'react'
import type { FormEvent } from 'react'
import type { InertiaFormProps } from '@inertiajs/react'
import OtpInput from '@/shared/ui/OtpInput'

interface OtpCodeFormProps {
    form: InertiaFormProps<{ code: string }>
    onSubmit: (e?: FormEvent) => void
}

/** A one-time-code input with its error; submits by itself as soon as the 6th digit is entered. */
export default function OtpCodeForm({ form, onSubmit }: OtpCodeFormProps) {
    const autoSubmit = useEffectEvent(() => {
        if (!form.processing) onSubmit()
    })

    useEffect(() => {
        if (/^\d{6}$/.test(form.data.code)) autoSubmit()
    }, [form.data.code])

    return (
        <form onSubmit={onSubmit}>
            <div className="mb-3">
                <OtpInput value={form.data.code} onChange={(code) => form.setData('code', code)} />
            </div>
            {form.errors.code && <div className="text-danger small mb-0">{form.errors.code}</div>}
        </form>
    )
}
