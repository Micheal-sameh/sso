import { useForm } from '@inertiajs/react'
import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { AuthHeading, AuthLogo } from '@/components/auth/AuthHeader'
import EmailField from '@/components/auth/EmailField'
import NewPasswordFields from '@/components/auth/NewPasswordFields'
import TurnstileField, { useTurnstile } from '@/components/auth/TurnstileField'
import AuthLayout from '@/components/layouts/AuthLayout'

interface ResetPasswordProps {
    token: string
    email: string
}

interface ResetPasswordForm {
    token: string
    email: string
    password: string
    password_confirmation: string
    'cf-turnstile-response': string
}

export default function ResetPassword({ token, email }: ResetPasswordProps) {
    const { t } = useTranslation('auth')
    const form = useForm<ResetPasswordForm>({
        token,
        email,
        password: '',
        password_confirmation: '',
        'cf-turnstile-response': '',
    })
    const turnstile = useTurnstile(form.data['cf-turnstile-response'], (value) => form.setData('cf-turnstile-response', value))

    const submit = (e: FormEvent) => {
        e.preventDefault()
        form.post('/reset-password', { onFinish: turnstile.reset })
    }

    return (
        <AuthLayout>
            <AuthLogo className="mb-3" />
            <AuthHeading title={t('resetPassword.chooseNewPassword')} subtitle={t('resetPassword.chooseSubtitle')} />

            <form onSubmit={submit}>
                <EmailField
                    label={t('resetPassword.email')}
                    value={form.data.email}
                    error={form.errors.email}
                    onChange={(value) => form.setData('email', value)}
                />

                <NewPasswordFields
                    password={form.data.password}
                    confirmation={form.data.password_confirmation}
                    error={form.errors.password}
                    onPasswordChange={(value) => form.setData('password', value)}
                    onConfirmationChange={(value) => form.setData('password_confirmation', value)}
                />

                <TurnstileField turnstile={turnstile} error={form.errors['cf-turnstile-response']} />

                <button type="submit" className="btn btn-primary w-100" disabled={form.processing || turnstile.pending}>
                    {t('resetPassword.resetPassword')}
                </button>
            </form>
        </AuthLayout>
    )
}
