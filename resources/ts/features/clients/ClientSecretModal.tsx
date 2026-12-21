import { useTranslation } from 'react-i18next'
import { useCopyToClipboard } from '@/lib/useCopyToClipboard'

interface ClientSecretModalProps {
    clientSecret: string | null
    logoutSecret: string | null
    onDismiss: () => void
}

/** Shows a newly made client secret and/or logout secret once, with copy buttons. */
export default function ClientSecretModal({ clientSecret, logoutSecret, onDismiss }: ClientSecretModalProps) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <div className="modal d-block modal-backdrop-custom" tabIndex={-1}>
            <div className="modal-dialog modal-dialog-centered">
                <div className="modal-content">
                    <div className="modal-header">
                        <h5 className="modal-title d-flex align-items-center">
                            <span className="icon-tile icon-tile-sm me-2" aria-hidden="true">
                                <i className="bi bi-key-fill" />
                            </span>
                            {t('clients.secretModal.title')}
                        </h5>
                    </div>
                    <div className="modal-body">
                        {clientSecret && <SecretField description={t('clients.secretModal.body')} secret={clientSecret} className="input-group mb-3" />}
                        {logoutSecret && (
                            <SecretField description={t('clients.secretModal.logoutSecretBody')} secret={logoutSecret} className="input-group" />
                        )}
                    </div>
                    <div className="modal-footer">
                        <button type="button" className="btn btn-primary" onClick={onDismiss}>
                            {t('clients.secretModal.saved')}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}

interface SecretFieldProps {
    description: string
    secret: string
    /** Class of the input group. */
    className: string
}

function SecretField({ description, secret, className }: SecretFieldProps) {
    const { t } = useTranslation('admin')
    const clipboard = useCopyToClipboard()
    const copied = clipboard.isCopied()

    const copy = () => clipboard.copy(secret)

    return (
        <>
            <p className="text-ava-muted small">{description}</p>
            <div className={className}>
                <input type="text" readOnly className="form-control font-monospace small" value={secret} />
                <button type="button" className="btn btn-outline-primary" onClick={() => copy().catch(() => undefined)} aria-label={t('clients.copyId')}>
                    <i className={`bi ${copied ? 'bi-check-lg' : 'bi-clipboard'}`} />
                </button>
            </div>
        </>
    )
}
