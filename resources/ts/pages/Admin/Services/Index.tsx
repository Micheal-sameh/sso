import { useTranslation } from 'react-i18next'
import { ServiceFormModal, ServiceCards, ServiceTable, type ServiceForm } from '@/features/services'
import AdminLayout from '@/shared/layouts/AdminLayout'
import AddButton from '@/shared/ui/AddButton'
import { useCrudModal } from '@/lib/useCrudModal'
import type { Service } from '@/types'

interface IndexProps {
    services: Service[]
}

const emptyForm: ServiceForm = { name: '', description: '' }

export default function Index({ services }: IndexProps) {
    const { t } = useTranslation(['admin', 'common'])
    const crud = useCrudModal<Service, ServiceForm>({
        url: '/admin/services',
        initialData: emptyForm,
        toFormData: (service) => ({ name: service.name, description: service.description ?? '' }),
        confirmDeleteKey: 'services.confirmDelete',
    })

    return (
        <AdminLayout
            title={t('services.title')}
            action={<AddButton label={t('services.addService')} onClick={crud.openCreateModal} />}
        >
            <p className="text-ava-muted mb-4">{t('services.description')}</p>

            <ServiceTable services={services} onEdit={crud.openEditModal} onDelete={crud.remove} />
            <ServiceCards services={services} onEdit={crud.openEditModal} onDelete={crud.remove} />

            {crud.showModal && (
                <ServiceFormModal crud={crud} />
            )}
        </AdminLayout>
    )
}
