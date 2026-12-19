import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { useInstallPrompt } from '@/lib/installPrompt'

/**
 * "Install the app" dialog: one-tap where the browser allows it, otherwise the manual steps.
 * Portaled to <body>: it's opened from the top bar, whose backdrop-filter would otherwise trap the fixed modal.
 */
export default function InstallAppDialog({ onClose }: { onClose: () => void }) {
    const { t } = useTranslation('common')
    const { canPromptNatively, isIos, install } = useInstallPrompt()

    return createPortal(
        <div className="modal d-block modal-backdrop-custom" tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="install-app-title">
            <div className="modal-dialog modal-dialog-centered">
                <div className="modal-content">
                    <div className="modal-header">
                        <h5 id="install-app-title" className="modal-title">{t('install.title')}</h5>
                        <button type="button" className="btn-close" aria-label={t('install.notNow')} onClick={onClose} />
                    </div>
                    <div className="modal-body">
                        <p className="mb-2">{t('install.body')}</p>
                        {!canPromptNatively && (
                            <p className="text-ava-muted small mb-0">{isIos ? t('install.ios') : t('install.manual')}</p>
                        )}
                    </div>
                    <div className="modal-footer">
                        <button type="button" className="btn btn-outline-primary" onClick={onClose}>
                            {t('install.notNow')}
                        </button>
                        {canPromptNatively && (
                            <button
                                type="button"
                                className="btn btn-primary"
                                onClick={async () => {
                                    await install()
                                    onClose()
                                }}
                            >
                                <i className="bi bi-download me-2" />
                                {t('install.install')}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>,
        document.body,
    )
}
