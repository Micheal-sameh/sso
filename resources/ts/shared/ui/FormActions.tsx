import { useTranslation } from 'react-i18next'

interface FormActionsProps {
    submitLabel: string
    processing: boolean
    onCancel: () => void
}

/** The submit and cancel buttons at the foot of a page form. */
export default function FormActions({ submitLabel, processing, onCancel }: FormActionsProps) {
    const { t } = useTranslation('common')

    return (
        <div className="form-footer">
            <button type="submit" className="btn btn-primary" disabled={processing}>
                {submitLabel}
            </button>
            <button type="button" className="btn btn-outline-primary" onClick={onCancel}>
                {t('actions.cancel')}
            </button>
        </div>
    )
}
