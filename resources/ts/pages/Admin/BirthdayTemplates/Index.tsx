import { useTranslation } from 'react-i18next'
import TemplateFormModal from '@/components/admin/birthdayTemplates/TemplateFormModal'
import { TemplateCards, TemplateTable } from '@/components/admin/birthdayTemplates/TemplateList'
import { emptyTemplateForm, templateToForm } from '@/components/admin/birthdayTemplates/types'
import type { BirthdayTemplate, Option, TemplateForm } from '@/components/admin/birthdayTemplates/types'
import AdminLayout from '@/components/layouts/AdminLayout'
import AddButton from '@/components/shared/AddButton'
import { useCrudModal } from '@/lib/useCrudModal'

interface IndexProps {
    templates: BirthdayTemplate[]
    stages: Option[]
    groups: Option[]
}

export default function Index({ templates, stages, groups }: IndexProps) {
    const { t } = useTranslation(['admin', 'common'])
    const crud = useCrudModal<BirthdayTemplate, TemplateForm>({
        url: '/admin/birthday-templates',
        initialData: emptyTemplateForm,
        toFormData: templateToForm,
        confirmDeleteKey: 'birthdayTemplates.confirmDelete',
        createData: emptyTemplateForm,
    })

    return (
        <AdminLayout
            title={t('birthdayTemplates.title')}
            action={<AddButton label={t('birthdayTemplates.add')} onClick={crud.openCreateModal} />}
        >
            <p className="text-ava-muted mb-4">{t('birthdayTemplates.description')}</p>

            <TemplateTable templates={templates} onEdit={crud.openEditModal} onDelete={crud.remove} />
            <TemplateCards templates={templates} onEdit={crud.openEditModal} onDelete={crud.remove} />

            {crud.showModal && (
                <TemplateFormModal
                    form={crud.form}
                    editing={crud.editing}
                    stages={stages}
                    groups={groups}
                    onSubmit={crud.submit}
                    onClose={crud.closeModal}
                />
            )}
        </AdminLayout>
    )
}
