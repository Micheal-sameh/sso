import { useTranslation } from 'react-i18next'
import { AvatarPreview, AvatarUploadMessage } from '@/components/avatarUpload/AvatarUploadParts'
import { useAvatarUpload } from '@/components/avatarUpload/useAvatarUpload'
import AuthLayout from '@/components/layouts/AuthLayout'
import AvaLogo from '@/components/shared/AvaLogo'
import FormField from '@/components/shared/FormField'

interface AvatarUploadProps {
    status: 'form' | 'success' | 'invalid'
    userName?: string
    avatar?: string | null
    token?: string
    action?: 'uploaded' | 'removed'
}

export default function AvatarUpload({ status, userName, avatar, token, action }: AvatarUploadProps) {
    const { t } = useTranslation('common')
    const { form, preview, onAvatarChange, submit, removePhoto } = useAvatarUpload(token, avatar)

    if (status === 'invalid') {
        return (
            <AvatarUploadMessage icon="bi-exclamation-circle text-danger">
                {t('avatarUpload.linkExpired')}
            </AvatarUploadMessage>
        )
    }

    if (status === 'success') {
        return (
            <AvatarUploadMessage icon="bi-check-circle text-success">
                {t(action === 'removed' ? 'avatarUpload.removeSuccessMessage' : 'avatarUpload.successMessage', { userName })}
            </AvatarUploadMessage>
        )
    }

    return (
        <AuthLayout>
            <div className="text-center mb-4">
                <AvaLogo size={56} />
                <p className="text-ava-muted small mt-2 mb-0">{t('avatarUpload.updateProfilePicture', { userName })}</p>
            </div>

            <AvatarPreview preview={preview} userName={userName} />

            <form onSubmit={submit}>
                <FormField label={t('avatarUpload.choosePhoto')} htmlFor="avatar" error={form.errors.avatar} className="mb-4">
                    <input
                        id="avatar"
                        type="file"
                        accept="image/*"
                        className="form-control"
                        onChange={onAvatarChange}
                    />
                </FormField>

                <button type="submit" className="btn btn-primary w-100" disabled={form.processing || !form.data.avatar}>
                    {t('avatarUpload.uploadPhoto')}
                </button>
            </form>

            {avatar && (
                <button
                    type="button"
                    className="btn btn-link text-danger w-100 mt-2"
                    onClick={removePhoto}
                    disabled={form.processing}
                >
                    {t('avatarUpload.removePhoto')}
                </button>
            )}

            <p className="text-center text-ava-muted text-tiny mt-4 mb-0">
                {t('avatarUpload.poweredBy')}
            </p>
        </AuthLayout>
    )
}
