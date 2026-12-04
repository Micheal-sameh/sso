import type { FormEvent, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import FormField from '@/components/shared/FormField'
import FormModal from '@/components/shared/FormModal'

interface NamedRecordFormModalProps {
    /** The `admin` translation section holding `modal.createTitle`, `modal.editTitle`, `modal.name` and `modal.namePlaceholder`. */
    section: string
    /** Name of the record being edited, or null when creating one. */
    editingName: string | null
    createLabel: string
    name: string
    nameError?: string
    onNameChange: (value: string) => void
    processing: boolean
    onSubmit: (e: FormEvent) => void
    onClose: () => void
    /** The fields that follow the name field. */
    children: ReactNode
}

/** The create/edit modal of a simple admin record that has a name plus a few more fields. */
export default function NamedRecordFormModal({
    section,
    editingName,
    createLabel,
    name,
    nameError,
    onNameChange,
    processing,
    onSubmit,
    onClose,
    children,
}: NamedRecordFormModalProps) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <FormModal
            title={editingName !== null ? t(`${section}.modal.editTitle`, { name: editingName }) : t(`${section}.modal.createTitle`)}
            submitLabel={editingName !== null ? t('actions.saveChanges') : createLabel}
            processing={processing}
            onSubmit={onSubmit}
            onClose={onClose}
        >
            <FormField label={t(`${section}.modal.name`)} htmlFor="name" error={nameError}>
                <input
                    id="name"
                    className="form-control"
                    placeholder={t(`${section}.modal.namePlaceholder`)}
                    value={name}
                    onChange={(e) => onNameChange(e.target.value)}
                />
            </FormField>
            {children}
        </FormModal>
    )
}
