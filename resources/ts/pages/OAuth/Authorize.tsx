import { usePage } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import AuthLayout from '@/components/layouts/AuthLayout'
import { AccountSwitchList, ClientConnection, ConsentButtons, ConsentUserSummary, ScopeList } from '@/components/oauth/ConsentParts'
import PostForm from '@/components/shared/PostForm'
import type { SharedProps } from '@/types'

interface AuthorizeProps {
    client: { name: string; logo: string | null; homepage_url: string | null }
    scopes: { id: string; description: string }[]
    authRequest: string
    state: string
}

export default function Authorize({ client, scopes, authRequest, state }: AuthorizeProps) {
    const { t } = useTranslation('oauth')
    const { auth, other_accounts } = usePage<SharedProps>().props
    const intended = window.location.pathname + window.location.search

    return (
        <AuthLayout wide>
            <ClientConnection client={client} />

            <div className="text-center mb-4">
                <h4 className="mb-0">{t('authorize.wantsToAccess', { clientName: client.name })}</h4>
            </div>

            {auth.user && <ConsentUserSummary user={auth.user} />}

            <ScopeList clientName={client.name} scopes={scopes} />

            <ConsentButtons authRequest={authRequest} state={state} />

            {other_accounts.length > 0 && <AccountSwitchList accounts={other_accounts} intended={intended} />}

            <PostForm action="/accounts/add" fields={{ intended }} className="text-center mt-3">
                <button type="submit" className="btn btn-link btn-sm text-ava-secondary text-decoration-none p-0">
                    {t('authorize.useAnotherAccount')}
                </button>
            </PostForm>

            <p className="text-ava-muted small text-center mt-4 mb-0 pt-3 border-top">
                {t('authorize.revokeNotice')}
            </p>
        </AuthLayout>
    )
}
