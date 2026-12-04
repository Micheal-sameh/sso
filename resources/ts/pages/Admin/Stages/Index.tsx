import { useTranslation } from 'react-i18next'
import StageFormModal from '@/components/admin/stages/StageFormModal'
import type { StageForm } from '@/components/admin/stages/StageFormModal'
import { StageCards, StageTable } from '@/components/admin/stages/StageList'
import AdminLayout from '@/components/layouts/AdminLayout'
import AddButton from '@/components/shared/AddButton'
import { useCrudModal } from '@/lib/useCrudModal'
import type { Stage } from '@/types'

interface IndexProps {
    stages: Stage[]
}

const emptyForm: StageForm = { name: '', code: '' }

export default function Index({ stages }: IndexProps) {
    const { t } = useTranslation(['admin', 'common'])
    const crud = useCrudModal<Stage, StageForm>({
        url: '/admin/stages',
        initialData: emptyForm,
        toFormData: (stage) => ({ name: stage.name, code: stage.code }),
        confirmDeleteKey: 'stages.confirmDelete',
    })

    return (
        <AdminLayout
            title={t('stages.title')}
            action={<AddButton label={t('stages.addStage')} onClick={crud.openCreateModal} />}
        >
            <p className="text-ava-muted mb-4">{t('stages.description')}</p>

            <StageTable stages={stages} onEdit={crud.openEditModal} onDelete={crud.remove} />
            <StageCards stages={stages} onEdit={crud.openEditModal} onDelete={crud.remove} />

            {crud.showModal && (
                <StageFormModal form={crud.form} editing={crud.editing} onSubmit={crud.submit} onClose={crud.closeModal} />
            )}
        </AdminLayout>
    )
}
