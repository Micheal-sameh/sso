import { useForm } from '@inertiajs/react'
import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { AuthHeading, AuthLogo } from '@/components/auth/AuthHeader'
import EmailField from '@/components/auth/EmailField'
import AuthLayout from '@/components/layouts/AuthLayout'

interface ForgotPasswordForm {
    email: string
}

export default function ForgotPassword() {
    const { t } = useTranslation('auth')
    const form = useForm<ForgotPasswordForm>({ email: '' })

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
            <AuthHeading title={t('forgotPassword.resetYourPassword')} subtitle={t('forgotPassword.subtitle')} />

            <form onSubmit={submit}>
                <EmailField
                    label={t('forgotPassword.email')}
                    value={form.data.email}
                    error={form.errors.email}
                    onChange={(value) => form.setData('email', value)}
                    autoFocus
                />

                <button type="submit" className="btn btn-primary w-100" disabled={form.processing}>
                    {t('forgotPassword.sendResetLink')}
                </button>
            </form>
        </AuthLayout>
    )
}
