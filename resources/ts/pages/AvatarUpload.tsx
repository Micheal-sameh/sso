import { useTranslation } from 'react-i18next'
import { AvatarPreview, AvatarUploadMessage, useAvatarUpload } from '@/features/avatar-upload'
import AuthLayout from '@/shared/layouts/AuthLayout'
import AvaLogo from '@/shared/ui/AvaLogo'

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
            <AvatarUploadMessage icon="bi-exclamation-circle" tone="danger">
                {t('avatarUpload.linkExpired')}
            </AvatarUploadMessage>
        )
    }

    if (status === 'success') {
        return (
            <AvatarUploadMessage icon="bi-check-circle" tone="success">
                {t(action === 'removed' ? 'avatarUpload.removeSuccessMessage' : 'avatarUpload.successMessage', { userName })}
            </AvatarUploadMessage>
        )
    }

    return (
        <AuthLayout>
            <div className="text-center mb-4">
                <div className="d-lg-none mb-3">
                    <AvaLogo size={44} />
                </div>
                <h3 className="h5 mb-0">{t('avatarUpload.updateProfilePicture', { userName })}</h3>
            </div>

            <AvatarPreview preview={preview} userName={userName} />

            <form onSubmit={submit}>
                <div className="mb-4">
                    <label htmlFor="avatar" className="dropzone">
                        <i className="bi bi-image" aria-hidden="true" />
                        <span className="dropzone-title">{form.data.avatar?.name ?? t('avatarUpload.choosePhoto')}</span>
                        <span className="dropzone-hint">{t('avatarUpload.hint')}</span>
                        <input id="avatar" type="file" accept="image/*" className="visually-hidden" onChange={onAvatarChange} />
                    </label>
                    {form.errors.avatar && <div className="text-danger small mt-1">{form.errors.avatar}</div>}
                </div>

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
