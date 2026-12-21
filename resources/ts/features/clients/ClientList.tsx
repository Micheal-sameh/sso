import { useTranslation } from 'react-i18next'
import { useCopyToClipboard } from '@/lib/useCopyToClipboard'
import ActionMenu from '@/shared/ui/ActionMenu'
import ClientLogo from '@/shared/ui/ClientLogo'
import DataTable from '@/shared/ui/DataTable'
import RecordCardRow from '@/shared/ui/RecordCardRow'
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

const CLIENT_COLUMNS = [
    'clients.table.appName',
    'clients.table.clientId',
    'clients.table.type',
    'clients.table.access',
    'table.status',
    'clients.table.redirectUri',
] as const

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
        <DataTable columns={CLIENT_COLUMNS.map((key) => t(key))}>
            {clients.map((client) => (
                <tr key={client.id}>
                    <td>
                        <div className="d-flex align-items-center gap-2">
                            <ClientLogo client={client} size={32} />
                            <div>
                                <div className="fw-semibold">{client.app_name}</div>
                                {client.homepage_url && <div className="text-ava-muted text-tiny">{client.homepage_url}</div>}
                            </div>
                        </div>
                    </td>
                    <td>
                        <CopyId id={client.oauth_client.id} />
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
        </DataTable>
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
                        <CopyId id={client.oauth_client.id} />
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
