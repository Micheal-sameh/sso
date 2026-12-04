import type { FormEvent, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

interface FormModalProps {
    title: ReactNode
    submitLabel: ReactNode
    processing: boolean
    onSubmit: (e: FormEvent) => void
    onClose: () => void
    /** Extra class for the dialog, such as modal-lg. */
    dialogClassName?: string
    children: ReactNode
}

/** A modal dialog wrapping a form, with Cancel and submit buttons in its footer. */
export default function FormModal({
    title,
    submitLabel,
    processing,
    onSubmit,
    onClose,
    dialogClassName = '',
    children,
}: FormModalProps) {
    const { t } = useTranslation('common')

    return (
        <div className="modal d-block modal-backdrop-custom" tabIndex={-1}>
            <div className={`modal-dialog ${dialogClassName}`.trim()}>
                <div className="modal-content">
                    <div className="modal-header">
                        <h5 className="modal-title">{title}</h5>
                        <button type="button" className="btn-close" onClick={onClose} />
                    </div>
                    <form onSubmit={onSubmit}>
                        <div className="modal-body">{children}</div>
                        <div className="modal-footer">
                            <button type="button" className="btn btn-outline-primary" onClick={onClose}>
                                {t('actions.cancel')}
                            </button>
                            <button type="submit" className="btn btn-primary" disabled={processing}>
                                {submitLabel}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    )
}
