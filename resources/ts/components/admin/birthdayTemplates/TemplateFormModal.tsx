import type { FormEvent } from 'react'
import type { InertiaFormProps } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import FormField from '@/components/shared/FormField'
import FormModal from '@/components/shared/FormModal'
import TemplateTargetFields from './TemplateTargetFields'
import type { BirthdayTemplate, Option, TemplateForm } from './types'

interface TemplateFormModalProps {
    form: InertiaFormProps<TemplateForm>
    editing: BirthdayTemplate | null
    stages: Option[]
    groups: Option[]
    onSubmit: (e: FormEvent) => void
    onClose: () => void
}

export default function TemplateFormModal({ form, editing, stages, groups, onSubmit, onClose }: TemplateFormModalProps) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <FormModal
            title={
                editing
                    ? t('birthdayTemplates.modal.editTitle', { name: editing.name })
                    : t('birthdayTemplates.modal.createTitle')
            }
            submit={{
                label: editing ? t('actions.saveChanges') : t('birthdayTemplates.add'),
                processing: form.processing,
                onSubmit,
            }}
            onClose={onClose}
            dialogClassName="modal-lg"
        >
            <FormField label={t('birthdayTemplates.modal.name')} htmlFor="tpl-name" error={form.errors.name}>
                <input
                    id="tpl-name"
                    className="form-control"
                    value={form.data.name}
                    onChange={(e) => form.setData('name', e.target.value)}
                />
            </FormField>

            <FormField
                label={t('birthdayTemplates.modal.message')}
                htmlFor="tpl-message"
                help={t('birthdayTemplates.placeholders')}
                error={form.errors.message}
            >
                <textarea
                    id="tpl-message"
                    className="form-control"
                    rows={4}
                    value={form.data.message}
                    onChange={(e) => form.setData('message', e.target.value)}
                />
            </FormField>

            <TemplateTargetFields form={form} stages={stages} groups={groups} />

            <div className="row g-3 align-items-end">
                <FormField
                    className="col-12 col-md-4"
                    label={t('birthdayTemplates.modal.priority')}
                    htmlFor="tpl-priority"
                    help={t('birthdayTemplates.modal.priorityHelp')}
                    error={form.errors.priority}
                >
                    <input
                        id="tpl-priority"
                        type="number"
                        min={0}
                        max={1000}
                        className="form-control"
                        value={form.data.priority}
                        onChange={(e) => form.setData('priority', Number(e.target.value))}
                    />
                </FormField>
                <div className="col-12 col-md-4">
                    <div className="form-check form-switch mb-2">
                        <input
                            id="tpl-active"
                            type="checkbox"
                            className="form-check-input"
                            checked={form.data.is_active}
                            onChange={(e) => form.setData('is_active', e.target.checked)}
                        />
                        <label className="form-check-label" htmlFor="tpl-active">
                            {t('birthdayTemplates.modal.isActive')}
                        </label>
                    </div>
                </div>
            </div>
        </FormModal>
    )
}
