import type { FormEvent } from 'react'
import { useForm } from '@inertiajs/react'
import type { Stage } from '@/types'

export interface CreateForm {
    name: string
    email: string
    phone: string
    date_of_birth: string
    gender: string
    membership_code: string
    password: string
    password_confirmation: string
    role: string
    stage_id: string
}

/** The admin create-user form, defaulting to the first stage, and its submit handler. */
export function useUserCreateForm(stages: Stage[]) {
    const form = useForm<CreateForm>({
        name: '',
        email: '',
        phone: '',
        date_of_birth: '',
        gender: '',
        membership_code: '',
        password: '',
        password_confirmation: '',
        role: 'user',
        stage_id: stages[0] ? String(stages[0].id) : '',
    })

    const submit = (e: FormEvent) => {
        e.preventDefault()
        form.post('/admin/users')
    }

    return { form, submit }
}
