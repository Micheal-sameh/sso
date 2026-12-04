import type { FormEvent } from 'react'
import { useForm } from '@inertiajs/react'
import type { User } from '@/types'

export interface EditForm {
    name: string
    email: string
    phone: string
    date_of_birth: string
    gender: string
    role: string
    stage_id: string
    avatar: File | null
}

/** The admin user edit form, prefilled from the user, and its submit handler. */
export function useUserEditForm(user: User) {
    const form = useForm<EditForm>({
        name: user.name,
        email: user.email ?? '',
        phone: user.phone ?? '',
        date_of_birth: user.date_of_birth ?? '',
        gender: user.gender ?? '',
        role: user.role,
        stage_id: String(user.stage.id),
        avatar: null,
    })

    const submit = (e: FormEvent) => {
        e.preventDefault()
        // PHP never parses multipart bodies on a genuine PUT request (only POST), and
        // Inertia's usual auto-fix for this only triggers when a File is actually present
        // in the payload. Since avatar is optional here, force POST + _method spoofing
        // ourselves so the request parses correctly whether or not a photo was chosen.
        form.transform((data) => ({ ...data, _method: 'put' }))
        form.post(`/admin/users/${user.id}`, { forceFormData: true })
    }

    return { form, submit }
}
