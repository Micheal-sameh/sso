import { router } from '@inertiajs/react'
import { Trans, useTranslation } from 'react-i18next'
import AuthLayout from '@/components/layouts/AuthLayout'
import { AuthLogo } from './AuthHeader'

interface OAuthNoticeProps {
    /** The `oauth` translation section holding `title`, `description` and `backToAccount`. */
    section: string
    /** Bootstrap icon class, e.g. `bi-shield-lock`. */
    icon: string
    clientName: string
}

/** A full-page notice that an OAuth sign-in to a client cannot continue, with a way back to the account. */
export default function OAuthNotice({ section, icon, clientName }: OAuthNoticeProps) {
    const { t } = useTranslation('oauth')

    return (
        <AuthLayout>
            <AuthLogo />
            <div className="text-center">
                <div className="icon-circle text-ava-primary mx-auto mb-3">
                    <i className={`bi ${icon}`} />
                </div>
                <h4 className="mb-2">{t(`${section}.title`)}</h4>
                <p className="text-ava-muted mb-4">
                    <Trans t={t} i18nKey={`${section}.description`} values={{ clientName }} components={{ strong: <strong /> }} />
                </p>
                <button type="button" className="btn btn-primary w-100" onClick={() => router.visit('/account')}>
                    {t(`${section}.backToAccount`)}
                </button>
            </div>
        </AuthLayout>
    )
}
