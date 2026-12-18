import type { FormEvent } from 'react'
import { useForm } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import { AuthHeading, AuthLogo, NewPasswordFields } from '@/features/auth'
import AuthLayout from '@/shared/layouts/AuthLayout'
import HoneypotField from '@/shared/ui/HoneypotField'

interface ResetPasswordLinkProps {
    status: 'form' | 'success' | 'invalid'
    token?: string
}

interface ResetPasswordLinkForm {
    password: string
    password_confirmation: string
    hp_extra: string
}

function StatusMessage({ variant, icon, message }: { variant: 'danger' | 'success'; icon: string; message: string }) {
    return (
        <AuthLayout>
            <AuthLogo />
            <div className={`security-icon security-icon-${variant}`}>
                <i className={`bi ${icon}`} />
            </div>
            <p className="text-center text-ava-muted mb-0">{message}</p>
        </AuthLayout>
    )
}

export default function ResetPasswordLink({ status, token }: ResetPasswordLinkProps) {
    const { t } = useTranslation(['auth', 'common'])
    const form = useForm<ResetPasswordLinkForm>({ password: '', password_confirmation: '', hp_extra: '' })

    const submit = (e: FormEvent) => {
        e.preventDefault()
        form.post(`/reset-password/link/${token}`)
    }

    if (status === 'invalid') {
        return <StatusMessage variant="danger" icon="bi-exclamation-circle" message={t('common:avatarUpload.linkExpired')} />
    }

    if (status === 'success') {
        return <StatusMessage variant="success" icon="bi-check-lg" message={t('resetPassword.success')} />
    }

    return (
        <AuthLayout>
            <AuthLogo className="mb-3" />
            <AuthHeading title={t('resetPassword.chooseNewPassword')} subtitle={t('resetPassword.chooseSubtitle')} />

            <form onSubmit={submit}>
                <HoneypotField value={form.data.hp_extra} onChange={(value) => form.setData('hp_extra', value)} />
                <NewPasswordFields
                    password={form.data.password}
                    confirmation={form.data.password_confirmation}
                    error={form.errors.password}
                    onPasswordChange={(value) => form.setData('password', value)}
                    onConfirmationChange={(value) => form.setData('password_confirmation', value)}
                />

                <button type="submit" className="btn btn-primary w-100" disabled={form.processing}>
                    {t('resetPassword.resetPassword')}
                </button>
            </form>
        </AuthLayout>
    )
}
