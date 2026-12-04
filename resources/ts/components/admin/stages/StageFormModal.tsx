import type { FormEvent } from 'react'
import type { InertiaFormProps } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import FormField from '@/components/shared/FormField'
import FormModal from '@/components/shared/FormModal'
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
        <FormModal
            title={editing ? t('stages.modal.editTitle', { name: editing.name }) : t('stages.modal.createTitle')}
            submitLabel={editing ? t('actions.saveChanges') : t('stages.addStage')}
            processing={form.processing}
            onSubmit={onSubmit}
            onClose={onClose}
        >
            <FormField label={t('stages.modal.name')} htmlFor="name" error={form.errors.name}>
                <input
                    id="name"
                    className="form-control"
                    placeholder={t('stages.modal.namePlaceholder')}
                    value={form.data.name}
                    onChange={(e) => form.setData('name', e.target.value)}
                />
            </FormField>
            <FormField label={t('stages.modal.code')} htmlFor="code" error={form.errors.code}>
                <input
                    id="code"
                    className="form-control"
                    placeholder={t('stages.modal.codePlaceholder')}
                    value={form.data.code}
                    onChange={(e) => form.setData('code', e.target.value)}
                />
            </FormField>
        </FormModal>
    )
}
