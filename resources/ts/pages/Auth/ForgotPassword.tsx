import { useForm } from '@inertiajs/react'
import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { AuthHeading, AuthLogo, EmailField } from '@/features/auth'
import AuthLayout from '@/shared/layouts/AuthLayout'
import HoneypotField from '@/shared/ui/HoneypotField'

interface ForgotPasswordForm {
    email: string
    hp_extra: string
}

export default function ForgotPassword() {
    const { t } = useTranslation('auth')
    const form = useForm<ForgotPasswordForm>({ email: '', hp_extra: '' })

    const submit = (e: FormEvent) => {
        e.preventDefault()
        form.post('/forgot-password')
    }

    return (
        <AuthLayout>
            <AuthLogo className="mb-3" />
            <a href="/login" className="back-link">
                <i className="bi bi-arrow-left" />
                {t('forgotPassword.backToSignIn')}
            </a>
            <div className="auth-icon-tile" aria-hidden="true"><i className="bi bi-key" /></div>
            <AuthHeading title={t('forgotPassword.resetYourPassword')} subtitle={t('forgotPassword.subtitle')} />

            <form onSubmit={submit}>
                <HoneypotField value={form.data.hp_extra} onChange={(value) => form.setData('hp_extra', value)} />
                <EmailField
                    label={t('forgotPassword.email')}
                    value={form.data.email}
                    error={form.errors.email}
                    onChange={(value) => form.setData('email', value)}
                    autoFocus
                />

                <button type="submit" className="btn btn-primary w-100" disabled={form.processing}>
                    {t('forgotPassword.sendResetLink')}
                    <i className="bi bi-send ms-2 rtl-flip" />
                </button>
            </form>
        </AuthLayout>
    )
}
