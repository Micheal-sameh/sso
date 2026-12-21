import { router } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import ActionMenu from '@/shared/ui/ActionMenu'
import DataTable from '@/shared/ui/DataTable'
import EmptyState from '@/shared/ui/EmptyState'
import RecordCardRow from '@/shared/ui/RecordCardRow'
import { rowIgnore, rowLink, rowLinkHost } from '@/lib/rowLink'
import type { Service } from '@/types'

interface ServiceListProps {
    services: Service[]
    onEdit: (service: Service) => void
    onDelete: (service: Service) => void
}

const visitService = (service: Service) => router.visit(`/admin/services/${service.id}`)

function ManageUsersButton({ service }: { service: Service }) {
    const { t } = useTranslation('admin')

    return (
        <button type="button" className="btn btn-sm btn-primary" onClick={() => visitService(service)} {...rowLink}>
            <i className="bi bi-people me-1" />
            {t('services.manageUsers')}
        </button>
    )
}

export function ServiceTable({ services, onEdit, onDelete }: ServiceListProps) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <DataTable
            columns={[t('table.name'), t('table.description'), t('table.servants'), t('table.students')]}
            footer={services.length === 0 && <EmptyState icon="bi-journal-bookmark" message={t('services.empty')} />}
        >
            {services.map((service) => (
                <tr key={service.id} className="cursor-pointer" {...rowLinkHost}>
                    <td>
                        <div className="d-flex align-items-center gap-3">
                            <span className="icon-tile icon-tile-sm" aria-hidden="true">
                                <i className="bi bi-journal-bookmark" />
                            </span>
                            <span className="fw-semibold">{service.name}</span>
                        </div>
                    </td>
                    <td className="text-ava-muted">{service.description ?? '—'}</td>
                    <td>
                        <span className="role-chip">{service.servants_count ?? 0}</span>
                    </td>
                    <td>
                        <span className="role-chip">{service.students_count ?? 0}</span>
                    </td>
                    <td className="text-nowrap" {...rowIgnore}>
                        <div className="d-flex align-items-center justify-content-end gap-2">
                            <ManageUsersButton service={service} />
                            <ActionMenu
                                items={[
                                    { label: t('common:actions.edit'), icon: 'bi-pencil', onClick: () => onEdit(service) },
                                    { label: t('common:actions.delete'), icon: 'bi-trash', danger: true, onClick: () => onDelete(service) },
                                ]}
                            />
                        </div>
                    </td>
                </tr>
            ))}
        </DataTable>
    )
}

export function ServiceCards({ services, onEdit, onDelete }: ServiceListProps) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <div className="d-md-none">
            {services.map((service) => (
                <div key={service.id} className="record-card cursor-pointer" {...rowLinkHost}>
                    <div className="d-flex align-items-center gap-3 mb-2">
                        <span className="icon-tile icon-tile-sm" aria-hidden="true">
                            <i className="bi bi-journal-bookmark" />
                        </span>
                        <div className="fw-semibold">{service.name}</div>
                    </div>
                    <div className="text-ava-muted text-tiny mb-2">{service.description ?? '—'}</div>

                    <RecordCardRow label={t('table.servants')}>
                        <span className="text-ava-muted">{service.servants_count ?? 0}</span>
                    </RecordCardRow>
                    <RecordCardRow label={t('table.students')}>
                        <span className="text-ava-muted">{service.students_count ?? 0}</span>
                    </RecordCardRow>

                    <div className="record-card-actions" {...rowIgnore}>
                        <ManageUsersButton service={service} />
                        <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onEdit(service)}>
                            {t('common:actions.edit')}
                        </button>
                        <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onDelete(service)}>
                            {t('common:actions.delete')}
                        </button>
                    </div>
                </div>
            ))}
            {services.length === 0 && <div className="ava-card text-center text-ava-muted py-4">{t('services.empty')}</div>}
        </div>
    )
}
