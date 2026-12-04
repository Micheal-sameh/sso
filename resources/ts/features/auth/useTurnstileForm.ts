import type { FormEvent } from 'react'
import { useForm } from '@inertiajs/react'
import type { FormDataType } from '@inertiajs/core'
import { useTurnstile } from './TurnstileField'

type TurnstileFormData = { 'cf-turnstile-response': string }

/**
 * An Inertia form guarded by Turnstile: wires the `cf-turnstile-response` field to
 * the widget and posts to `url`, resetting the single-use token once the request finishes.
 */
export function useTurnstileForm<TForm extends FormDataType<TForm> & TurnstileFormData>(url: string, initialData: TForm) {
    const form = useForm<TForm>(initialData)
    // Updater form: a literal key is not assignable to the generic TForm's key type.
    const setToken = (value: string) => form.setData((data) => ({ ...data, 'cf-turnstile-response': value }))
    const turnstile = useTurnstile(form.data['cf-turnstile-response'], setToken)

    const submit = (e: FormEvent) => {
        e.preventDefault()
        form.post(url, { onFinish: turnstile.reset })
    }

    return { form, turnstile, submit }
}
