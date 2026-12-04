import type { FormEvent } from 'react'
import type { InertiaFormProps } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import FormField from '@/components/shared/FormField'
import FormModal from '@/components/shared/FormModal'
import type { Group } from '@/types'

export interface GroupForm {
    name: string
    description: string
}

interface GroupFormModalProps {
    form: InertiaFormProps<GroupForm>
    editing: Group | null
    onSubmit: (e: FormEvent) => void
    onClose: () => void
}

export default function GroupFormModal({ form, editing, onSubmit, onClose }: GroupFormModalProps) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <FormModal
            title={editing ? t('groups.modal.editTitle', { name: editing.name }) : t('groups.modal.createTitle')}
            submitLabel={editing ? t('actions.saveChanges') : t('groups.addGroup')}
            processing={form.processing}
            onSubmit={onSubmit}
            onClose={onClose}
        >
            <FormField label={t('groups.modal.name')} htmlFor="name" error={form.errors.name}>
                <input
                    id="name"
                    className="form-control"
                    placeholder={t('groups.modal.namePlaceholder')}
                    value={form.data.name}
                    onChange={(e) => form.setData('name', e.target.value)}
                />
            </FormField>
            <FormField label={t('groups.modal.description')} htmlFor="description" error={form.errors.description}>
                <textarea
                    id="description"
                    className="form-control"
                    rows={3}
                    value={form.data.description}
                    onChange={(e) => form.setData('description', e.target.value)}
                />
            </FormField>
        </FormModal>
    )
}
