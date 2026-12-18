import { useTranslation } from 'react-i18next'
import { AuthHeading, AuthLogo, EmailField, NewPasswordFields, TurnstileField, useTurnstileForm } from '@/features/auth'
import AuthLayout from '@/shared/layouts/AuthLayout'
import HoneypotField from '@/shared/ui/HoneypotField'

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
    hp_extra: string
}

export default function ResetPassword({ token, email }: ResetPasswordProps) {
    const { t } = useTranslation('auth')
    const { form, turnstile, submit } = useTurnstileForm<ResetPasswordForm>('/reset-password', {
        token,
        email,
        password: '',
        password_confirmation: '',
        'cf-turnstile-response': '',
        hp_extra: '',
    })

    return (
        <AuthLayout>
            <AuthLogo className="mb-3" />
            <AuthHeading title={t('resetPassword.chooseNewPassword')} subtitle={t('resetPassword.chooseSubtitle')} />

            <form onSubmit={submit}>
                <HoneypotField value={form.data.hp_extra} onChange={(value) => form.setData('hp_extra', value)} />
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
