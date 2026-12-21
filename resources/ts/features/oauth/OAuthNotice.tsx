import { router, usePage } from '@inertiajs/react'
import { Trans, useTranslation } from 'react-i18next'
import AuthLayout from '@/shared/layouts/AuthLayout'
import { AuthLogo } from '@/features/auth'
import PostForm from '@/shared/ui/PostForm'
import type { SharedProps } from '@/types'
import { AccountSwitchList } from './ConsentParts'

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
    const { other_accounts } = usePage<SharedProps>().props
    // Come back to this authorize request after switching, so access is re-checked for the new account.
    const intended = window.location.pathname + window.location.search

    return (
        <AuthLayout>
            <AuthLogo />
            <div className="text-center">
                <div className="icon-tile notice-icon mx-auto mb-4">
                    <i className={`bi ${icon}`} aria-hidden="true" />
                </div>
                <h3 className="mb-2">{t(`${section}.title`)}</h3>
                <p className="text-ava-muted mb-4">
                    <Trans t={t} i18nKey={`${section}.description`} values={{ clientName }} components={{ strong: <strong /> }} />
                </p>
                <button type="button" className="btn btn-primary w-100" onClick={() => router.visit('/account')}>
                    {t(`${section}.backToAccount`)}
                </button>
            </div>

            {other_accounts.length > 0 && <AccountSwitchList accounts={other_accounts} intended={intended} />}

            <PostForm action="/accounts/add" fields={{ intended }} className="text-center mt-3">
                <button type="submit" className="btn btn-link btn-sm text-ava-secondary text-decoration-none p-0">
                    {t('authorize.useAnotherAccount')}
                </button>
            </PostForm>
        </AuthLayout>
    )
}
