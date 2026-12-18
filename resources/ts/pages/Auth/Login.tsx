import { Trans, useTranslation } from 'react-i18next'
import { AuthHeading, AuthLogo, PasskeyLoginButton, PasswordInput, TurnstileField, useTurnstileForm } from '@/features/auth'
import AuthLayout from '@/shared/layouts/AuthLayout'
import HoneypotField from '@/shared/ui/HoneypotField'
import FormField from '@/shared/ui/FormField'

interface LoginProps {
    client?: { name: string; logo: string | null }
}

interface LoginForm {
    membership_code: string
    password: string
    remember: boolean
    'cf-turnstile-response': string
    hp_extra: string
}

export default function Login({ client }: LoginProps) {
    const { t } = useTranslation('auth')
    const { form, turnstile, submit } = useTurnstileForm<LoginForm>('/login', {
        membership_code: '',
        password: '',
        remember: false,
        'cf-turnstile-response': '',
        hp_extra: '',
    })

    return (
        <AuthLayout>
            <AuthLogo />

            {client && (
                <div className="app-requesting-banner mb-4">
                    <i className="bi bi-app-indicator" />
                    <Trans t={t} i18nKey="login.appRequestingBanner" values={{ clientName: client.name }} components={{ strong: <strong /> }} />
                </div>
            )}

            <AuthHeading title={t('login.signInToAccount')} subtitle={t('login.welcomeBack')} />

            <form onSubmit={submit}>
                <HoneypotField value={form.data.hp_extra} onChange={(value) => form.setData('hp_extra', value)} />
                <FormField label={t('login.membershipCode')} htmlFor="membership_code" error={form.errors.membership_code}>
                    <div className="input-icon-field">
                        <i className="bi bi-person input-icon" />
                        <input
                            id="membership_code"
                            type="text"
                            className="form-control"
                            placeholder={t('placeholders.membershipCode')}
                            autoComplete="username webauthn"
                            value={form.data.membership_code}
                            onChange={(e) => form.setData('membership_code', e.target.value)}
                            autoFocus
                        />
                    </div>
                </FormField>

                <FormField label={t('login.password')} htmlFor="password" error={form.errors.password}>
                    <PasswordInput
                        id="password"
                        placeholder={t('placeholders.password')}
                        autoComplete="current-password"
                        value={form.data.password}
                        onChange={(value) => form.setData('password', value)}
                    />
                </FormField>

                <div className="d-flex align-items-center justify-content-between gap-3 mb-3">
                    <div className="form-check mb-0">
                        <input
                            id="remember"
                            type="checkbox"
                            className="form-check-input"
                            checked={form.data.remember}
                            onChange={(e) => form.setData('remember', e.target.checked)}
                        />
                        <label className="form-check-label fw-normal text-ava-muted" htmlFor="remember">{t('login.rememberMe')}</label>
                    </div>
                    <a href="/forgot-password" className="text-ava-secondary text-decoration-none small fw-semibold">
                        {t('login.forgotPassword')}
                    </a>
                </div>

                <TurnstileField turnstile={turnstile} error={form.errors['cf-turnstile-response']} />

                <button type="submit" className="btn btn-primary w-100" disabled={form.processing || turnstile.pending}>
                    {t('login.signIn')}
                    <i className="bi bi-arrow-right ms-2 rtl-flip" />
                </button>
            </form>

            <PasskeyLoginButton remember={() => form.data.remember} />

            <p className="text-center text-ava-muted text-tiny mt-4 mb-0">
                {t('login.needHelp')}{' '}
                <a href="mailto:avarewase.dc@gmail.com" className="fw-semibold text-body">avarewase.dc@gmail.com</a>
            </p>
        </AuthLayout>
    )
}
