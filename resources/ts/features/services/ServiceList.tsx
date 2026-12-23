import { router } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import CollectionTile from '@/shared/ui/CollectionTile'
import EmptyState from '@/shared/ui/EmptyState'
import type { Service } from '@/types'

interface ServiceListProps {
    services: Service[]
    /** Shown when there is nothing to list; defaults to the "none yet" text. */
    emptyMessage?: string
    onEdit: (service: Service) => void
    onDelete: (service: Service) => void
}

/** The services as cards with their servant and student counts; the whole card opens the member list. */
export function ServiceTiles({ services, emptyMessage, onEdit, onDelete }: ServiceListProps) {
    const { t } = useTranslation(['admin', 'common'])

    if (services.length === 0) {
        return <EmptyState icon="bi-journal-bookmark" message={emptyMessage ?? t('services.empty')} />
    }

    return (
        <div className="collection-grid">
            {services.map((service) => (
                <CollectionTile
                    key={service.id}
                    icon="bi-journal-bookmark"
                    name={service.name}
                    abbreviation={service.abbreviation}
                    description={service.description}
                    openLabel={t('services.manageUsers')}
                    onOpen={() => router.visit(`/admin/services/${service.id}`)}
                    menu={[
                        { label: t('common:actions.edit'), icon: 'bi-pencil', onClick: () => onEdit(service) },
                        { label: t('common:actions.delete'), icon: 'bi-trash', danger: true, onClick: () => onDelete(service) },
                    ]}
                    facts={
                        <>
                            <span className="role-chip">
                                <i className="bi bi-person-workspace me-1" aria-hidden="true" />
                                {t('table.servants')}: {service.servants_count ?? 0}
                            </span>
                            <span className="role-chip">
                                <i className="bi bi-mortarboard me-1" aria-hidden="true" />
                                {t('table.students')}: {service.students_count ?? 0}
                            </span>
                        </>
                    }
                />
            ))}
        </div>
    )
}
