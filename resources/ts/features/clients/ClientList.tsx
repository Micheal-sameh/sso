import { useTranslation } from 'react-i18next'
import { useCopyToClipboard } from '@/lib/useCopyToClipboard'
import ActionMenu from '@/shared/ui/ActionMenu'
import ClientLogo from '@/shared/ui/ClientLogo'
import EmptyState from '@/shared/ui/EmptyState'
import StatusBadge from '@/shared/ui/StatusBadge'
import type { ClientMeta } from '@/types'

interface ClientListProps {
    clients: ClientMeta[]
    onEdit: (client: ClientMeta) => void
    onRevoke: (client: ClientMeta) => void
}

function useAccessModeLabels(): Record<ClientMeta['access_mode'], string> {
    const { t } = useTranslation(['admin', 'common'])

    return {
        all: t('targeting.all'),
        stage: t('targeting.stage'),
        specific: t('targeting.specific'),
        group: t('targeting.group'),
        service: t('targeting.service'),
        selected: t('targeting.selected'),
        all_except_users: t('targeting.allExceptUsers'),
    }
}

/** The client id, shortened, with a button that copies the full id and confirms it. */
function CopyId({ id }: { id: string }) {
    const { t } = useTranslation('admin')
    const clipboard = useCopyToClipboard()
    const copied = clipboard.isCopied()

    return (
        <span className="code-chip code-copy">
            {String(id).slice(0, 8)}…
            <button
                type="button"
                className={`code-copy-btn${copied ? ' is-copied' : ''}`}
                title={t('clients.copyId')}
                aria-label={t('clients.copyId')}
                onClick={() => clipboard.copy(id).catch(() => undefined)}
            >
                <i className={`bi ${copied ? 'bi-check2' : 'bi-copy'}`} aria-hidden="true" />
            </button>
            <span className="visually-hidden" role="status">
                {copied ? t('actions.copied') : ''}
            </span>
        </span>
    )
}

/** The registered clients as cards: who, what kind, how it is reached, and who may use it. */
export default function ClientList({ clients, onEdit, onRevoke }: ClientListProps) {
    const { t } = useTranslation(['admin', 'common'])
    const accessModeLabels = useAccessModeLabels()

    if (clients.length === 0) {
        return <EmptyState icon="bi-key" message={t('clients.empty')} />
    }

    return (
        <div className="client-grid">
            {clients.map((client) => {
                const revoked = client.oauth_client.revoked

                return (
                    <article key={client.id} className={`client-tile${revoked ? ' is-revoked' : ''}`}>
                        <header className="client-tile-head">
                            <ClientLogo client={client} size={48} />
                            <div className="min-w-0 flex-grow-1">
                                <h3 className="client-tile-name text-truncate">{client.app_name}</h3>
                                {client.homepage_url && (
                                    <div className="text-ava-muted text-tiny text-truncate" dir="ltr">
                                        {client.homepage_url.replace(/^https?:\/\//, '')}
                                    </div>
                                )}
                            </div>
                            <StatusBadge status={revoked ? 'revoked' : 'active'} />
                        </header>

                        <dl className="client-tile-facts">
                            <div>
                                <dt>{t('clients.table.type')}</dt>
                                <dd>
                                    <StatusBadge status={client.is_internal ? 'internal' : 'external'} />
                                </dd>
                            </div>
                            <div>
                                <dt>{t('clients.table.access')}</dt>
                                <dd>
                                    <span className="role-chip">{accessModeLabels[client.access_mode]}</span>
                                </dd>
                            </div>
                            <div>
                                <dt>{t('clients.table.clientId')}</dt>
                                <dd>
                                    <CopyId id={client.oauth_client.id} />
                                </dd>
                            </div>
                            <div>
                                <dt>{t('clients.table.redirectUri')}</dt>
                                <dd className="text-truncate" dir="ltr" title={client.oauth_client.redirect_uris[0]}>
                                    {client.oauth_client.redirect_uris[0] ?? '—'}
                                </dd>
                            </div>
                        </dl>

                        <footer className="client-tile-foot">
                            <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onEdit(client)}>
                                <i className="bi bi-pencil me-1" aria-hidden="true" />
                                {t('common:actions.edit')}
                            </button>
                            {!revoked && (
                                <ActionMenu
                                    items={[{ label: t('actions.revoke'), icon: 'bi-slash-circle', danger: true, onClick: () => onRevoke(client) }]}
                                />
                            )}
                        </footer>
                    </article>
                )
            })}
        </div>
    )
}
