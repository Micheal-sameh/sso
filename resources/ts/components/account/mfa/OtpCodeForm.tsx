import type { FormEvent, ReactNode } from 'react'
import type { InertiaFormProps } from '@inertiajs/react'
import OtpInput from '@/components/shared/OtpInput'

interface OtpCodeFormProps {
    form: InertiaFormProps<{ code: string }>
    onSubmit: (e: FormEvent) => void
    buttonClassName: string
    children: ReactNode
}

/** A one-time-code input with its error and a submit button whose content is `children`. */
export default function OtpCodeForm({ form, onSubmit, buttonClassName, children }: OtpCodeFormProps) {
    return (
        <form onSubmit={onSubmit}>
            <div className="mb-3">
                <OtpInput value={form.data.code} onChange={(code) => form.setData('code', code)} />
            </div>
            {form.errors.code && <div className="text-danger small mb-3">{form.errors.code}</div>}
            <button type="submit" className={buttonClassName} disabled={form.processing}>
                {children}
            </button>
        </form>
    )
}
