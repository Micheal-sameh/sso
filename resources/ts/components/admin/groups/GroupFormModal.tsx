import type { FormEvent } from 'react'
import type { InertiaFormProps } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import NamedRecordFormModal from '@/components/admin/NamedRecordFormModal'
import FormField from '@/components/shared/FormField'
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
        <NamedRecordFormModal
            section="groups"
            editingName={editing?.name ?? null}
            createLabel={t('groups.addGroup')}
            name={form.data.name}
            nameError={form.errors.name}
            onNameChange={(value) => form.setData('name', value)}
            processing={form.processing}
            onSubmit={onSubmit}
            onClose={onClose}
        >
            <FormField label={t('groups.modal.description')} htmlFor="description" error={form.errors.description}>
                <textarea
                    id="description"
                    className="form-control"
                    rows={3}
                    value={form.data.description}
                    onChange={(e) => form.setData('description', e.target.value)}
                />
            </FormField>
        </NamedRecordFormModal>
    )
}
