import type { FormEvent } from 'react'
import { useForm } from '@inertiajs/react'

interface PasswordForm {
    current_password: string
    password: string
    password_confirmation: string
    code: string
}

/** The change-password form: submit closes on success; close discards input and errors. */
export function useChangePasswordForm(onClose: () => void) {
    const form = useForm<PasswordForm>({
        current_password: '',
        password: '',
        password_confirmation: '',
        code: '',
    })

    const submit = (e: FormEvent) => {
        e.preventDefault()
        form.post('/account/password', {
            preserveScroll: true,
            onSuccess: () => {
                onClose()
                form.reset()
            },
        })
    }

    const close = () => {
        onClose()
        form.reset()
        form.clearErrors()
    }

    return { form, submit, close }
}
