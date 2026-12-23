import { useTranslation } from 'react-i18next'
import { ServiceFormModal, ServiceTiles, type ServiceForm } from '@/features/services'
import AdminLayout from '@/shared/layouts/AdminLayout'
import AddButton from '@/shared/ui/AddButton'
import ListSearch from '@/shared/ui/ListSearch'
import Pagination from '@/shared/ui/Pagination'
import StatTiles from '@/shared/ui/StatTiles'
import { useCrudModal } from '@/lib/useCrudModal'
import { useDebouncedFilters } from '@/lib/useDebouncedFilters'
import type { PaginatedData, Service } from '@/types'

interface IndexProps {
    services: PaginatedData<Service>
    /** Counts over every service, not just the page shown. */
    totals: { services: number; servants: number; students: number }
    filters: { search?: string }
}

const emptyForm: ServiceForm = { name: '', abbreviation: '', description: '' }

export default function Index({ services, totals, filters }: IndexProps) {
    const { t } = useTranslation(['admin', 'common'])
    const filterState = useDebouncedFilters('/admin/services', { search: filters.search ?? '' })
    const crud = useCrudModal<Service, ServiceForm>({
        url: '/admin/services',
        initialData: emptyForm,
        toFormData: (service) => ({ name: service.name, abbreviation: service.abbreviation ?? '', description: service.description ?? '' }),
        confirmDeleteKey: 'services.confirmDelete',
    })

    return (
        <AdminLayout
            title={t('services.title')}
            action={<AddButton label={t('services.addService')} onClick={crud.openCreateModal} />}
        >
            <p className="text-ava-muted mb-3">{t('services.description')}</p>

            <StatTiles
                compact
                tiles={[
                    { label: t('services.title'), value: totals.services },
                    { label: t('table.servants'), value: totals.servants },
                    { label: t('table.students'), value: totals.students },
                ]}
            />

            <ListSearch
                value={filterState.values.search}
                onChange={(value) => filterState.setFilter('search', value)}
                label={t('services.search')}
                placeholder={t('services.searchPlaceholder')}
            />

            {services.total > 0 && (
                <p className="list-summary">
                    {t('services.showing', { from: (services.current_page - 1) * services.per_page + 1, to: (services.current_page - 1) * services.per_page + services.data.length, total: services.total })}
                </p>
            )}

            <ServiceTiles
                services={services.data}
                emptyMessage={filters.search ? t('services.noMatch') : undefined}
                onEdit={crud.openEditModal}
                onDelete={crud.remove}
            />

            <div className="mt-3">
                <Pagination pagination={services} />
            </div>

            {crud.showModal && (
                <ServiceFormModal crud={crud} />
            )}
        </AdminLayout>
    )
}
