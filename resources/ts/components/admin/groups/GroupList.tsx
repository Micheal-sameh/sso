import { router } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import ActionMenu from '@/components/shared/ActionMenu'
import EmptyState from '@/components/shared/EmptyState'
import RecordCardRow from '@/components/shared/RecordCardRow'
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
        <button type="button" className="btn btn-sm btn-primary" onClick={() => visitGroup(group)}>
            <i className="bi bi-people me-1" />
            {t('groups.manageUsers')}
        </button>
    )
}

export function GroupTable({ groups, onEdit, onDelete }: GroupListProps) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <div className="ava-card d-none d-md-block">
            <div className="table-responsive">
                <table className="table mb-0">
                    <thead>
                        <tr>
                            <th>{t('table.name')}</th>
                            <th>{t('table.description')}</th>
                            <th>{t('table.users')}</th>
                            <th />
                        </tr>
                    </thead>
                    <tbody>
                        {groups.map((group) => (
                            <tr key={group.id} role="button" className="cursor-pointer" onClick={() => visitGroup(group)}>
                                <td className="fw-semibold">{group.name}</td>
                                <td className="text-ava-muted">{group.description ?? '—'}</td>
                                <td className="text-ava-muted">{group.users_count ?? 0}</td>
                                <td className="text-nowrap" onClick={(e) => e.stopPropagation()}>
                                    <div className="d-flex align-items-center justify-content-end gap-2">
                                        <ManageUsersButton group={group} />
                                        <ActionMenu
                                            items={[
                                                { label: t('common:actions.edit'), icon: 'bi-pencil', onClick: () => onEdit(group) },
                                                {
                                                    label: t('common:actions.delete'),
                                                    icon: 'bi-trash',
                                                    danger: true,
                                                    onClick: () => onDelete(group),
                                                },
                                            ]}
                                        />
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {groups.length === 0 && <EmptyState icon="bi-collection" message={t('groups.empty')} />}
            </div>
        </div>
    )
}

export function GroupCards({ groups, onEdit, onDelete }: GroupListProps) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <div className="d-md-none">
            {groups.map((group) => (
                <div key={group.id} className="record-card cursor-pointer" role="button" onClick={() => visitGroup(group)}>
                    <div className="fw-semibold mb-1">{group.name}</div>
                    <div className="text-ava-muted text-tiny mb-2">{group.description ?? '—'}</div>

                    <RecordCardRow label={t('table.users')}>
                        <span className="text-ava-muted">{group.users_count ?? 0}</span>
                    </RecordCardRow>

                    <div className="record-card-actions" onClick={(e) => e.stopPropagation()}>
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
