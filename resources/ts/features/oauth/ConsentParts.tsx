import { useTranslation } from 'react-i18next'
import AvaLogo from '@/shared/ui/AvaLogo'
import AvatarInitials from '@/shared/ui/AvatarInitials'
import PostForm from '@/shared/ui/PostForm'
import UserAvatar from '@/shared/ui/UserAvatar'
import type { SharedProps, SharedUser } from '@/types'

/** The requesting app's logo (or its initials) pointing at the Ava logo. */
export function ClientConnection({ client }: { client: { name: string; logo: string | null } }) {
    return (
        <div className="app-connection mb-4">
            {client.logo ? (
                <img src={client.logo} alt={client.name} width={48} height={48} className="app-card-logo" />
            ) : (
                <div className="app-card-logo app-card-logo-fallback">{client.name.slice(0, 2).toUpperCase()}</div>
            )}
            <i className="bi bi-arrow-right" />
            <AvaLogo size={48} />
        </div>
    )
}

/** Who is granting access: avatar, name, membership code and email. */
export function ConsentUserSummary({ user }: { user: SharedUser }) {
    return (
        <div className="user-summary mb-4">
            <UserAvatar name={user.name} src={user.avatar} size={44} />
            <div className="min-w-0">
                <div className="fw-semibold text-truncate">{user.name}</div>
                <div className="user-summary-code">{user.membership_code}</div>
                {user.email && <div className="text-ava-muted small text-truncate">{user.email}</div>}
            </div>
        </div>
    )
}

/** The permissions the app is asking for. */
export function ScopeList({ clientName, scopes }: { clientName: string; scopes: { id: string; description: string }[] }) {
    const { t } = useTranslation('oauth')

    return (
        <div className="mb-4">
            <p className="fw-semibold small mb-2">{t('authorize.thisWillAllow', { clientName })}</p>
            <div className="consent-permissions">
                {scopes.map((scope) => (
                    <div key={scope.id} className="permission-row">
                        <span className="permission-check">
                            <i className="bi bi-check-lg" />
                        </span>
                        <span>{scope.description}</span>
                    </div>
                ))}
            </div>
        </div>
    )
}

/**
 * Deny and Allow. These submit as real top-level browser navigations (not
 * Inertia/XHR). The server redirects across origins back to the requesting
 * app, and a cross-origin redirect can only be followed safely by a full
 * navigation — following it via fetch/XHR would be blocked by CORS.
 */
export function ConsentButtons({ authRequest, state }: { authRequest: string; state: string }) {
    const { t } = useTranslation('oauth')

    return (
        <div className="button-pair">
            <PostForm action="/oauth/authorize" fields={{ _method: 'DELETE', auth_token: authRequest, state }}>
                <button type="submit" className="btn btn-outline-primary w-100">
                    {t('authorize.deny')}
                </button>
            </PostForm>
            <PostForm action="/oauth/authorize" fields={{ auth_token: authRequest, state }}>
                <button type="submit" className="btn btn-primary w-100">
                    {t('authorize.allowAccess')}
                </button>
            </PostForm>
        </div>
    )
}

interface AccountSwitchListProps {
    accounts: SharedProps['other_accounts']
    /** Where to come back to after switching: this consent screen. */
    intended: string
}

/** The other accounts signed in on this browser, to approve as one of them instead. */
export function AccountSwitchList({ accounts, intended }: AccountSwitchListProps) {
    const { t } = useTranslation('oauth')

    return (
        <div className="mt-4 pt-3 border-top">
            <p className="fw-semibold small mb-2">{t('authorize.switchAccount')}</p>
            <div className="d-flex flex-column gap-2">
                {accounts.map((account) => (
                    <PostForm key={account.id} action="/accounts/switch" fields={{ user_id: account.id, intended }}>
                        <button
                            type="submit"
                            className="account-switch-btn"
                        >
                            <AvatarInitials name={account.name} size={40} />
                            <span className="flex-grow-1 min-w-0">
                                <span className="d-block fw-semibold text-truncate">{account.name}</span>
                                <span className="d-block small text-ava-muted text-truncate">
                                    {account.membership_code.toUpperCase()}
                                    {account.email ? ` · ${account.email}` : ''}
                                </span>
                            </span>
                            <i className="bi bi-chevron-right text-ava-muted" />
                        </button>
                    </PostForm>
                ))}
            </div>
        </div>
    )
}
