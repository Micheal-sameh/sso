import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { router, useForm } from '@inertiajs/react'

interface AvatarUploadForm {
    avatar: File | null
}

/** The chosen file, its preview, and upload/remove for a one-time avatar upload link. */
export function useAvatarUpload(token: string | undefined, avatar: string | null | undefined) {
    const [preview, setPreview] = useState<string | null>(avatar ?? null)
    const form = useForm<AvatarUploadForm>({ avatar: null })

    const onAvatarChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] ?? null
        form.setData('avatar', file)

        if (file) {
            const reader = new FileReader()
            reader.onload = () => setPreview(reader.result as string)
            reader.readAsDataURL(file)
        }
    }

    const submit = (e: FormEvent) => {
        e.preventDefault()
        form.post(`/avatar-upload/${token}`, { forceFormData: true })
    }

    const removePhoto = () => {
        router.delete(`/avatar-upload/${token}`)
    }

    return { form, preview, onAvatarChange, submit, removePhoto }
}
