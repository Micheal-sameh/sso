import { useTranslation } from 'react-i18next'
import ActionMenu from '@/shared/ui/ActionMenu'
import DataTable from '@/shared/ui/DataTable'
import EmptyState from '@/shared/ui/EmptyState'
import RecordCardRow from '@/shared/ui/RecordCardRow'
import type { Stage } from '@/types'

interface StageListProps {
    stages: Stage[]
    onEdit: (stage: Stage) => void
    onDelete: (stage: Stage) => void
}

/** A stage can only be deleted once no users are assigned to it. */
function deleteBlockedReason(stage: Stage, reason: string): string | undefined {
    return (stage.users_count ?? 0) > 0 ? reason : undefined
}

export function StageTable({ stages, onEdit, onDelete }: StageListProps) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <DataTable
            columns={[t('table.name'), t('table.code'), t('table.users')]}
            footer={stages.length === 0 && <EmptyState icon="bi-signpost-split" message={t('stages.empty')} />}
        >
            {stages.map((stage) => (
                <tr key={stage.id}>
                    <td>
                        <div className="d-flex align-items-center gap-3">
                            <span className="icon-tile icon-tile-sm" aria-hidden="true">
                                <i className="bi bi-signpost-split" />
                            </span>
                            <span className="fw-semibold">{stage.name}</span>
                        </div>
                    </td>
                    <td>
                        <span className="code-chip">{stage.code}</span>
                    </td>
                    <td>
                        <span className="role-chip">{stage.users_count ?? 0}</span>
                    </td>
                    <td className="text-end">
                        <ActionMenu
                            items={[
                                { label: t('common:actions.edit'), icon: 'bi-pencil', onClick: () => onEdit(stage) },
                                {
                                    label: t('common:actions.delete'),
                                    icon: 'bi-trash',
                                    danger: true,
                                    disabled: (stage.users_count ?? 0) > 0,
                                    title: deleteBlockedReason(stage, t('stages.reassignBeforeDelete')),
                                    onClick: () => onDelete(stage),
                                },
                            ]}
                        />
                    </td>
                </tr>
            ))}
        </DataTable>
    )
}

export function StageCards({ stages, onEdit, onDelete }: StageListProps) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <div className="d-md-none">
            {stages.map((stage) => (
                <div key={stage.id} className="record-card">
                    <div className="d-flex align-items-center justify-content-between mb-2">
                        <div className="fw-semibold">{stage.name}</div>
                        <span className="code-chip">{stage.code}</span>
                    </div>

                    <RecordCardRow label={t('table.users')}>
                        <span className="text-ava-muted">{stage.users_count ?? 0}</span>
                    </RecordCardRow>

                    <div className="record-card-actions">
                        <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onEdit(stage)}>
                            {t('common:actions.edit')}
                        </button>
                        <button
                            type="button"
                            className="btn btn-sm btn-outline-primary"
                            disabled={(stage.users_count ?? 0) > 0}
                            title={deleteBlockedReason(stage, t('stages.reassignBeforeDelete'))}
                            onClick={() => onDelete(stage)}
                        >
                            {t('common:actions.delete')}
                        </button>
                    </div>
                </div>
            ))}
            {stages.length === 0 && <div className="ava-card text-center text-ava-muted py-4">{t('stages.empty')}</div>}
        </div>
    )
}
