import type { FormEvent } from 'react'
import type { InertiaFormProps } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import NamedRecordFormModal from '@/components/admin/NamedRecordFormModal'
import FormField from '@/components/shared/FormField'
import type { Stage } from '@/types'

export interface StageForm {
    name: string
    code: string
}

interface StageFormModalProps {
    form: InertiaFormProps<StageForm>
    editing: Stage | null
    onSubmit: (e: FormEvent) => void
    onClose: () => void
}

export default function StageFormModal({ form, editing, onSubmit, onClose }: StageFormModalProps) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <NamedRecordFormModal
            section="stages"
            editingName={editing?.name ?? null}
            createLabel={t('stages.addStage')}
            name={form.data.name}
            nameError={form.errors.name}
            onNameChange={(value) => form.setData('name', value)}
            processing={form.processing}
            onSubmit={onSubmit}
            onClose={onClose}
        >
            <FormField label={t('stages.modal.code')} htmlFor="code" error={form.errors.code}>
                <input
                    id="code"
                    className="form-control"
                    placeholder={t('stages.modal.codePlaceholder')}
                    value={form.data.code}
                    onChange={(e) => form.setData('code', e.target.value)}
                />
            </FormField>
        </NamedRecordFormModal>
    )
}
