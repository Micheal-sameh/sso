import type { FormEvent, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import FormField from '@/components/shared/FormField'
import FormModal from '@/components/shared/FormModal'

/** The parts of an Inertia form with a `name` field that this modal uses. */
interface NameForm {
    data: { name: string }
    errors: { name?: string }
    processing: boolean
    setData: (key: 'name', value: string) => void
}

interface NamedRecordFormModalProps {
    /** The `admin` translation section holding `modal.createTitle`, `modal.editTitle`, `modal.name` and `modal.namePlaceholder`. */
    section: string
    /** The record being edited, or null when creating one. */
    editing: { name: string } | null
    createLabel: string
    form: NameForm
    onSubmit: (e: FormEvent) => void
    onClose: () => void
    /** The fields that follow the name field. */
    children: ReactNode
}

/** The create/edit modal of a simple admin record that has a name plus a few more fields. */
export default function NamedRecordFormModal({
    section,
    editing,
    createLabel,
    form,
    onSubmit,
    onClose,
    children,
}: NamedRecordFormModalProps) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <FormModal
            title={editing !== null ? t(`${section}.modal.editTitle`, { name: editing.name }) : t(`${section}.modal.createTitle`)}
            submitLabel={editing !== null ? t('actions.saveChanges') : createLabel}
            processing={form.processing}
            onSubmit={onSubmit}
            onClose={onClose}
        >
            <FormField label={t(`${section}.modal.name`)} htmlFor="name" error={form.errors.name}>
                <input
                    id="name"
                    className="form-control"
                    placeholder={t(`${section}.modal.namePlaceholder`)}
                    value={form.data.name}
                    onChange={(e) => form.setData('name', e.target.value)}
                />
            </FormField>
            {children}
        </FormModal>
    )
}
