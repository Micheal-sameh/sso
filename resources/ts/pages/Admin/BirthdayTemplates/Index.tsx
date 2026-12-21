import { useTranslation } from 'react-i18next'
import { TemplateFormModal, TemplateGrid, emptyTemplateForm, templateToForm, type BirthdayTemplate, type Option, type TemplateForm } from '@/features/birthday-templates'
import AdminLayout from '@/shared/layouts/AdminLayout'
import AddButton from '@/shared/ui/AddButton'
import StatTiles from '@/shared/ui/StatTiles'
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
    })

    return (
        <AdminLayout
            title={t('birthdayTemplates.title')}
            action={<AddButton label={t('birthdayTemplates.add')} onClick={crud.openCreateModal} />}
        >
            <p className="text-ava-muted mb-4">{t('birthdayTemplates.description')}</p>

            <StatTiles
                compact
                tiles={[
                    { label: t('birthdayTemplates.stats.total'), value: templates.length },
                    { label: t('birthdayTemplates.stats.active'), value: templates.filter((template) => template.is_active).length },
                ]}
            />

            <TemplateGrid templates={templates} onEdit={crud.openEditModal} onDelete={crud.remove} />

            {crud.showModal && (
                <TemplateFormModal
                    form={crud.form}
                    editing={crud.editing}
                    targets={{ stages, groups }}
                    onSubmit={crud.submit}
                    onClose={crud.closeModal}
                />
            )}
        </AdminLayout>
    )
}
