import { useRef } from 'react'
import type { FormEvent } from 'react'
import type { InertiaFormProps } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import FormField from '@/shared/ui/FormField'
import FormModal from '@/shared/ui/FormModal'
import TemplateTargetFields from './TemplateTargetFields'
import type { BirthdayTemplate, TemplateForm, TemplateTargets } from './types'

interface TemplateFormModalProps {
    form: InertiaFormProps<TemplateForm>
    editing: BirthdayTemplate | null
    targets: TemplateTargets
    onSubmit: (e: FormEvent) => void
    onClose: () => void
}

const PLACEHOLDERS = ['{name}', '{first_name}', '{age}'] as const
const SAMPLE: Record<string, string> = { '{name}': 'Mina Samir', '{first_name}': 'Mina', '{age}': '12' }

export default function TemplateFormModal({ form, editing, targets, onSubmit, onClose }: TemplateFormModalProps) {
    const { t } = useTranslation(['admin', 'common'])
    const messageRef = useRef<HTMLTextAreaElement>(null)
    const preview = form.data.message.replace(/\{(name|first_name|age)\}/g, (token) => SAMPLE[token])

    /** Puts the placeholder where the cursor is (or replaces the selection) and keeps typing from there. */
    const insertPlaceholder = (token: string) => {
        const field = messageRef.current
        const text = form.data.message
        const start = field?.selectionStart ?? text.length
        const end = field?.selectionEnd ?? text.length
        // A space before the token unless the cursor is at the start or already after whitespace.
        const spaced = start > 0 && !/\s$/.test(text.slice(0, start)) ? ` ${token}` : token
        form.setData('message', text.slice(0, start) + spaced + text.slice(end))
        requestAnimationFrame(() => {
            field?.focus()
            field?.setSelectionRange(start + spaced.length, start + spaced.length)
        })
    }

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
            <fieldset className="tpl-block">
                <legend className="tpl-block-title">{t('birthdayTemplates.modal.sectionMessage')}</legend>

                <FormField label={t('birthdayTemplates.modal.name')} htmlFor="tpl-name" error={form.errors.name}>
                    <input id="tpl-name" className="form-control" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} />
                </FormField>

                <FormField label={t('birthdayTemplates.modal.message')} htmlFor="tpl-message" error={form.errors.message}>
                    <textarea
                        id="tpl-message"
                        ref={messageRef}
                        className="form-control"
                        rows={4}
                        value={form.data.message}
                        onChange={(e) => form.setData('message', e.target.value)}
                    />
                </FormField>

                <div className="tpl-insert" role="group" aria-label={t('birthdayTemplates.modal.insert')}>
                    <span className="tpl-insert-label">{t('birthdayTemplates.modal.insert')}</span>
                    {PLACEHOLDERS.map((token) => (
                        <button key={token} type="button" className="template-token tpl-insert-btn" dir="ltr" onClick={() => insertPlaceholder(token)}>
                            {token}
                        </button>
                    ))}
                </div>

                <div className="tpl-preview">
                    <span className="tpl-insert-label">{t('birthdayTemplates.modal.preview')}</span>
                    <div className="template-bubble" dir="auto">
                        {preview || <span className="text-ava-muted">{t('birthdayTemplates.modal.previewEmpty')}</span>}
                    </div>
                </div>
            </fieldset>

            <fieldset className="tpl-block">
                <legend className="tpl-block-title">{t('birthdayTemplates.modal.sectionTargets')}</legend>
                <p className="text-ava-muted small mb-3">{t('birthdayTemplates.modal.targetsHelp')}</p>
                <TemplateTargetFields form={form} targets={targets} />
            </fieldset>

            <fieldset className="tpl-block mb-0">
                <legend className="tpl-block-title">{t('birthdayTemplates.modal.sectionSettings')}</legend>
                <div className="row g-3 align-items-start">
                    <FormField
                        className="col-12 col-md-5"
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
                    <div className="col-12 col-md-7">
                        <div className="switch-row mt-md-4">
                            <div className="min-w-0">
                                <label className="switch-row-title" htmlFor="tpl-active">
                                    {t('birthdayTemplates.modal.isActive')}
                                </label>
                                <div className="switch-row-help">{t('birthdayTemplates.modal.isActiveHelp')}</div>
                            </div>
                            <div className="form-check form-switch m-0">
                                <input
                                    id="tpl-active"
                                    type="checkbox"
                                    className="form-check-input"
                                    checked={form.data.is_active}
                                    onChange={(e) => form.setData('is_active', e.target.checked)}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </fieldset>
        </FormModal>
    )
}
