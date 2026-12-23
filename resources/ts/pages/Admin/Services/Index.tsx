import { useTranslation } from 'react-i18next'
import { ServiceFormModal, ServiceTiles, type ServiceForm } from '@/features/services'
import AdminLayout from '@/shared/layouts/AdminLayout'
import AddButton from '@/shared/ui/AddButton'
import StatTiles from '@/shared/ui/StatTiles'
import { useCrudModal } from '@/lib/useCrudModal'
import type { Service } from '@/types'

interface IndexProps {
    services: Service[]
}

const emptyForm: ServiceForm = { name: '', abbreviation: '', description: '' }

export default function Index({ services }: IndexProps) {
    const { t } = useTranslation(['admin', 'common'])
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
                    { label: t('services.title'), value: services.length },
                    { label: t('table.servants'), value: services.reduce((sum, service) => sum + (service.servants_count ?? 0), 0) },
                    { label: t('table.students'), value: services.reduce((sum, service) => sum + (service.students_count ?? 0), 0) },
                ]}
            />

            <ServiceTiles services={services} onEdit={crud.openEditModal} onDelete={crud.remove} />

            {crud.showModal && (
                <ServiceFormModal crud={crud} />
            )}
        </AdminLayout>
    )
}
