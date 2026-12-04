import { useState } from 'react'
import type { ChangeEvent } from 'react'
import { router } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import AvatarInitials from '@/components/shared/AvatarInitials'
import type { User } from '@/types'

interface UserAvatarFieldProps {
    user: User
    error?: string
    onFileChange: (file: File | null) => void
}

/** Avatar preview with a file picker and a button that deletes the stored photo. */
export default function UserAvatarField({ user, error, onFileChange }: UserAvatarFieldProps) {
    const { t } = useTranslation('admin')
    const [preview, setPreview] = useState<string | null>(user.avatar)

    const onAvatarChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] ?? null
        onFileChange(file)

        if (file) {
            const reader = new FileReader()
            reader.onload = () => setPreview(reader.result as string)
            reader.readAsDataURL(file)
        }
    }

    const removeAvatar = () => {
        router.delete(`/admin/users/${user.id}/avatar`, {
            onSuccess: () => setPreview(null),
        })
    }

    return (
        <div className="d-flex align-items-center gap-3 mb-4">
            {preview ? (
                <img src={preview} alt={user.name} width={80} height={80} className="rounded-circle object-fit-cover" />
            ) : (
                <AvatarInitials name={user.name} size={80} />
            )}
            <div>
                <input type="file" accept="image/*" className="form-control" onChange={onAvatarChange} />
                {error && <div className="text-danger small mt-1">{error}</div>}
                {preview && (
                    <button type="button" className="btn btn-link btn-sm text-danger px-0 mt-1" onClick={removeAvatar}>
                        {t('users.removePhoto')}
                    </button>
                )}
            </div>
        </div>
    )
}
