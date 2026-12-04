import { useTranslation } from 'react-i18next'
import ActionMenu from '@/components/shared/ActionMenu'
import ClientLogo from '@/components/shared/ClientLogo'
import RecordCardRow from '@/components/shared/RecordCardRow'
import StatusBadge from '@/components/shared/StatusBadge'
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
        all_except_users: t('targeting.allExceptUsers'),
    }
}

const copyId = (id: string) => {
    navigator.clipboard.writeText(id)
}

/** The registered clients: a table from md up, cards below. */
export default function ClientList(props: ClientListProps) {
    return (
        <>
            <ClientTable {...props} />
            <ClientCards {...props} />
        </>
    )
}

function ClientTable({ clients, onEdit, onRevoke }: ClientListProps) {
    const { t } = useTranslation(['admin', 'common'])
    const accessModeLabels = useAccessModeLabels()

    return (
        <div className="ava-card d-none d-md-block">
            <div className="table-responsive">
                <table className="table mb-0">
                    <thead>
                        <tr>
                            <th>{t('clients.table.appName')}</th>
                            <th>{t('clients.table.clientId')}</th>
                            <th>{t('clients.table.type')}</th>
                            <th>{t('clients.table.access')}</th>
                            <th>{t('table.status')}</th>
                            <th>{t('clients.table.redirectUri')}</th>
                            <th />
                        </tr>
                    </thead>
                    <tbody>
                        {clients.map((client) => (
                            <tr key={client.id}>
                                <td>
                                    <div className="d-flex align-items-center gap-2">
                                        <ClientLogo client={client} size={32} />
                                        <div>
                                            <div>{client.app_name}</div>
                                            {client.homepage_url && <div className="text-ava-muted text-tiny">{client.homepage_url}</div>}
                                        </div>
                                    </div>
                                </td>
                                <td>
                                    <code>{String(client.oauth_client.id).slice(0, 8)}...</code>
                                    <button type="button" className="btn btn-sm btn-link" onClick={() => copyId(client.oauth_client.id)}>
                                        <i className="bi bi-clipboard" />
                                    </button>
                                </td>
                                <td>
                                    <StatusBadge status={client.is_internal ? 'internal' : 'external'} />
                                </td>
                                <td>
                                    <span className="role-chip">{accessModeLabels[client.access_mode]}</span>
                                </td>
                                <td>
                                    <StatusBadge status={client.oauth_client.revoked ? 'revoked' : 'active'} />
                                </td>
                                <td className="text-truncate cell-truncate-220">{client.oauth_client.redirect_uris[0]}</td>
                                <td className="text-end">
                                    <ActionMenu
                                        items={[
                                            { label: t('common:actions.edit'), icon: 'bi-pencil', onClick: () => onEdit(client) },
                                            { label: t('actions.revoke'), icon: 'bi-slash-circle', danger: true, onClick: () => onRevoke(client) },
                                        ]}
                                    />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}

function ClientCards({ clients, onEdit, onRevoke }: ClientListProps) {
    const { t } = useTranslation(['admin', 'common'])
    const accessModeLabels = useAccessModeLabels()

    return (
        <div className="d-md-none">
            {clients.map((client) => (
                <div key={client.id} className="record-card">
                    <div className="d-flex align-items-center gap-3 mb-2">
                        <ClientLogo client={client} size={40} />
                        <div className="min-w-0">
                            <div className="fw-semibold text-truncate">{client.app_name}</div>
                            {client.homepage_url && <div className="text-ava-muted text-tiny text-truncate">{client.homepage_url}</div>}
                        </div>
                    </div>

                    <RecordCardRow label={t('clients.table.clientId')}>
                        <span className="d-flex align-items-center gap-1">
                            <code>{String(client.oauth_client.id).slice(0, 8)}...</code>
                            <button type="button" className="btn btn-sm btn-link p-0" onClick={() => copyId(client.oauth_client.id)}>
                                <i className="bi bi-clipboard" />
                            </button>
                        </span>
                    </RecordCardRow>
                    <RecordCardRow label={t('clients.table.type')}>
                        <StatusBadge status={client.is_internal ? 'internal' : 'external'} />
                    </RecordCardRow>
                    <RecordCardRow label={t('clients.table.access')}>
                        <span className="role-chip">{accessModeLabels[client.access_mode]}</span>
                    </RecordCardRow>
                    <RecordCardRow label={t('table.status')}>
                        <StatusBadge status={client.oauth_client.revoked ? 'revoked' : 'active'} />
                    </RecordCardRow>
                    <RecordCardRow label={t('clients.table.redirectUri')}>
                        <span className="text-ava-muted text-tiny text-truncate cell-truncate-220">{client.oauth_client.redirect_uris[0]}</span>
                    </RecordCardRow>

                    <div className="record-card-actions">
                        <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onEdit(client)}>
                            {t('common:actions.edit')}
                        </button>
                        <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onRevoke(client)}>
                            {t('actions.revoke')}
                        </button>
                    </div>
                </div>
            ))}
        </div>
    )
}
