import { useTranslation } from 'react-i18next'
import { useConfirmedDelete } from '@/lib/useConfirmedDelete'
import AdminLayout from '@/shared/layouts/AdminLayout'
import DataTable from '@/shared/ui/DataTable'
import EmptyState from '@/shared/ui/EmptyState'
import Pagination from '@/shared/ui/Pagination'
import RecordCardRow from '@/shared/ui/RecordCardRow'
import StatTiles from '@/shared/ui/StatTiles'
import StatusBadge from '@/shared/ui/StatusBadge'
import UserCell from '@/shared/ui/UserCell'
import type { PaginatedData, Token } from '@/types'

interface IndexProps {
    tokens: PaginatedData<Token>
}

export default function Index({ tokens }: IndexProps) {
    const { t } = useTranslation('admin')
    const revoke = useConfirmedDelete<Token>({
        url: (token) => `/admin/tokens/${token.id}`,
        message: () => t('tokens.confirmRevoke'),
        confirmLabel: t('actions.revoke'),
    })

    const revokedCount = tokens.data.filter((token) => token.revoked).length

    return (
        <AdminLayout title={t('tokens.title')}>
            <StatTiles
                compact
                tiles={[
                    { label: t('tokens.stats.total'), value: tokens.total },
                    { label: t('tokens.stats.active'), value: tokens.data.length - revokedCount },
                    { label: t('tokens.stats.revoked'), value: revokedCount },
                ]}
            />

            {/* Table view (md and up) */}
            <DataTable
                columns={[
                    t('tokens.table.user'),
                    t('tokens.table.client'),
                    t('tokens.table.scopes'),
                    t('tokens.table.created'),
                    t('tokens.table.expires'),
                    t('table.status'),
                ]}
                footer={tokens.data.length === 0 && <EmptyState icon="bi-ticket-perforated" message={t('tokens.empty')} />}
            >
                {tokens.data.map((token) => (
                    <tr key={token.id}>
                        <td>{token.user ? <UserCell user={token.user} /> : '—'}</td>
                        <td className="fw-semibold">{token.client.name}</td>
                        <td>
                            {token.scopes.map((scope) => (
                                <span key={scope} className="scope-chip me-1">
                                    {scope}
                                </span>
                            ))}
                        </td>
                        <td className="text-ava-muted text-nowrap">{token.created_at}</td>
                        <td className="text-ava-muted text-nowrap">{token.expires_at}</td>
                        <td>
                            <StatusBadge status={token.revoked ? 'revoked' : 'active'} />
                        </td>
                        <td className="text-end">
                            <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => revoke(token)}>
                                {t('actions.revoke')}
                            </button>
                        </td>
                    </tr>
                ))}
            </DataTable>

            {/* Card view (below md) */}
            <div className="d-md-none">
                {tokens.data.map((token) => (
                    <div key={token.id} className="record-card">
                        <div className="mb-2">
                            <div className="fw-semibold">{token.user?.name}</div>
                            <div className="text-ava-muted text-tiny">{token.user?.email}</div>
                        </div>

                        <RecordCardRow label={t('tokens.table.client')}>
                            <span>{token.client.name}</span>
                        </RecordCardRow>
                        <RecordCardRow label={t('tokens.table.scopes')}>
                            <span>
                                {token.scopes.map((scope) => (
                                    <span key={scope} className="scope-chip ms-1">
                                        {scope}
                                    </span>
                                ))}
                            </span>
                        </RecordCardRow>
                        <RecordCardRow label={t('tokens.table.created')}>
                            <span className="text-ava-muted text-tiny">{token.created_at}</span>
                        </RecordCardRow>
                        <RecordCardRow label={t('tokens.table.expires')}>
                            <span className="text-ava-muted text-tiny">{token.expires_at}</span>
                        </RecordCardRow>
                        <RecordCardRow label={t('table.status')}>
                            <StatusBadge status={token.revoked ? 'revoked' : 'active'} />
                        </RecordCardRow>

                        <div className="record-card-actions">
                            <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => revoke(token)}>
                                {t('actions.revoke')}
                            </button>
                        </div>
                    </div>
                ))}
                {tokens.data.length === 0 && <div className="ava-card text-center text-ava-muted py-4">{t('tokens.empty')}</div>}
            </div>

            <div className="mt-3">
                <Pagination pagination={tokens} />
            </div>
        </AdminLayout>
    )
}
