import { router } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import ActionMenu from '@/shared/ui/ActionMenu'
import DataTable from '@/shared/ui/DataTable'
import EmptyState from '@/shared/ui/EmptyState'
import RecordCardRow from '@/shared/ui/RecordCardRow'
import { rowIgnore, rowLink, rowLinkHost } from '@/lib/rowLink'
import type { Group } from '@/types'

interface GroupListProps {
    groups: Group[]
    onEdit: (group: Group) => void
    onDelete: (group: Group) => void
}

const visitGroup = (group: Group) => router.visit(`/admin/groups/${group.id}`)

function ManageUsersButton({ group }: { group: Group }) {
    const { t } = useTranslation('admin')

    return (
        <button type="button" className="btn btn-sm btn-primary" onClick={() => visitGroup(group)} {...rowLink}>
            <i className="bi bi-people me-1" />
            {t('groups.manageUsers')}
        </button>
    )
}

export function GroupTable({ groups, onEdit, onDelete }: GroupListProps) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <DataTable
            columns={[t('table.name'), t('table.description'), t('table.users')]}
            footer={groups.length === 0 && <EmptyState icon="bi-collection" message={t('groups.empty')} />}
        >
            {groups.map((group) => (
                <tr key={group.id} className="cursor-pointer" {...rowLinkHost}>
                    <td>
                        <div className="d-flex align-items-center gap-3">
                            <span className="icon-tile icon-tile-sm" aria-hidden="true">
                                <i className="bi bi-collection" />
                            </span>
                            <span className="fw-semibold">{group.name}</span>
                        </div>
                    </td>
                    <td className="text-ava-muted">{group.description ?? '—'}</td>
                    <td>
                        <span className="role-chip">{group.users_count ?? 0}</span>
                    </td>
                    <td className="text-nowrap" {...rowIgnore}>
                        <div className="d-flex align-items-center justify-content-end gap-2">
                            <ManageUsersButton group={group} />
                            <ActionMenu
                                items={[
                                    { label: t('common:actions.edit'), icon: 'bi-pencil', onClick: () => onEdit(group) },
                                    { label: t('common:actions.delete'), icon: 'bi-trash', danger: true, onClick: () => onDelete(group) },
                                ]}
                            />
                        </div>
                    </td>
                </tr>
            ))}
        </DataTable>
    )
}

export function GroupCards({ groups, onEdit, onDelete }: GroupListProps) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <div className="d-md-none">
            {groups.map((group) => (
                <div key={group.id} className="record-card cursor-pointer" {...rowLinkHost}>
                    <div className="d-flex align-items-center gap-3 mb-2">
                        <span className="icon-tile icon-tile-sm" aria-hidden="true">
                            <i className="bi bi-collection" />
                        </span>
                        <div className="fw-semibold">{group.name}</div>
                    </div>
                    <div className="text-ava-muted text-tiny mb-2">{group.description ?? '—'}</div>

                    <RecordCardRow label={t('table.users')}>
                        <span className="text-ava-muted">{group.users_count ?? 0}</span>
                    </RecordCardRow>

                    <div className="record-card-actions" {...rowIgnore}>
                        <ManageUsersButton group={group} />
                        <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onEdit(group)}>
                            {t('common:actions.edit')}
                        </button>
                        <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onDelete(group)}>
                            {t('common:actions.delete')}
                        </button>
                    </div>
                </div>
            ))}
            {groups.length === 0 && <div className="ava-card text-center text-ava-muted py-4">{t('groups.empty')}</div>}
        </div>
    )
}
