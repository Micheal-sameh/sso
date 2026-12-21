import { useTranslation } from 'react-i18next'
import { useConfirmedDelete } from '@/lib/useConfirmedDelete'
import AppLayout from '@/shared/layouts/AppLayout'
import EmptyState from '@/shared/ui/EmptyState'
import type { Token } from '@/types'

interface AppsProps {
    tokens: Token[]
}

/** The apps the user has let sign in for them, as cards with what each can reach and a way to cut it off. */
export default function Apps({ tokens }: AppsProps) {
    const { t } = useTranslation('account')
    const revoke = useConfirmedDelete<Token>({
        url: (token) => `/account/apps/${token.id}`,
        message: (token) => t('apps.revokeConfirm', { name: token.client.name }),
        confirmLabel: t('apps.revoke'),
    })

    return (
        <AppLayout>
            <header className="page-header connected-header">
                <div className="min-w-0">
                    <span className="eyebrow">{t('apps.eyebrow')}</span>
                    <h3 className="mb-0">{t('apps.title')}</h3>
                </div>
                {tokens.length > 0 && <span className="launcher-count connected-count">{t('apps.count', { count: tokens.length })}</span>}
            </header>
            <p className="connected-sub">{t('apps.subtitle')}</p>

            {tokens.length === 0 ? (
                <div className="connected-empty">
                    <EmptyState icon="bi-plug" message={t('apps.noAppsYet')} />
                    <p className="text-ava-muted text-center small mb-3">{t('apps.emptyHint')}</p>
                    <div className="text-center">
                        <a href="/account/my-apps" className="btn btn-outline-secondary btn-sm">
                            <i className="bi bi-box-arrow-up-right me-2" aria-hidden="true" />
                            {t('apps.browse')}
                        </a>
                    </div>
                </div>
            ) : (
                <div className="client-grid">
                    {tokens.map((token) => (
                        <article key={token.id} className="client-tile connected-tile">
                            <header className="client-tile-head">
                                <div className="app-card-logo app-card-logo-fallback connected-logo" aria-hidden="true">
                                    {token.client.name.slice(0, 2).toUpperCase()}
                                </div>
                                <div className="min-w-0 flex-grow-1">
                                    <h3 className="client-tile-name text-truncate">{token.client.name}</h3>
                                    <div className="text-ava-muted text-tiny">{t('apps.connectedOn', { date: token.created_at })}</div>
                                </div>
                            </header>

                            {token.scopes.length > 0 && (
                                <div>
                                    <div className="connected-label">{t('apps.canAccess')}</div>
                                    <div className="d-flex flex-wrap gap-1">
                                        {token.scopes.map((scope) => (
                                            <span key={scope} className="scope-chip">
                                                {scope}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <footer className="client-tile-foot">
                                <span className="text-ava-muted text-tiny">
                                    <i className="bi bi-clock me-1" aria-hidden="true" />
                                    {t('apps.expires', { date: token.expires_at })}
                                </span>
                                <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => revoke(token)}>
                                    <i className="bi bi-x-circle me-1" aria-hidden="true" />
                                    {t('apps.revoke')}
                                </button>
                            </footer>
                        </article>
                    ))}
                </div>
            )}
        </AppLayout>
    )
}
