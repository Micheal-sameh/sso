import { useTranslation } from 'react-i18next'
import OtpCodeForm from './OtpCodeForm'
import type { MfaSetup } from './useMfa'

/**
 * Show the QR code through an image element rather than injecting the markup: an SVG
 * loaded as an image can never run scripts or event handlers. The backend
 * returns raw SVG (Bacon) or an image data URI (other renderers).
 */
function qrCodeSrc(qrCode: string): string {
    return qrCode.startsWith('data:image/') ? qrCode : `data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrCode)}`
}

interface MfaSetupCardProps {
    setup: MfaSetup
    qrCodeSvg?: string
    secret?: string
}

function QrCodePanel({ qrCodeSvg, secret, onCopySecret }: { qrCodeSvg?: string; secret?: string; onCopySecret: () => void }) {
    const { t } = useTranslation('account')

    return (
        <div className="d-flex flex-column flex-sm-row gap-4 align-items-center align-items-sm-start bg-light rounded p-3 border">
            {qrCodeSvg && <img src={qrCodeSrc(qrCodeSvg)} alt={t('mfa.scanQrCode')} width={200} height={200} />}
            <div className="flex-grow-1 w-100">
                <p className="small fw-semibold mb-1">{t('mfa.cantScan')}</p>
                <p className="text-ava-muted small mb-2">{t('mfa.enterSetupKeyManually')}</p>
                <div className="input-group">
                    <input type="text" readOnly className="form-control font-monospace small" value={secret ?? ''} />
                    <button
                        type="button"
                        className="btn btn-outline-primary"
                        title={t('mfa.copyToClipboard')}
                        onClick={onCopySecret}
                    >
                        <i className="bi bi-clipboard" />
                    </button>
                </div>
            </div>
        </div>
    )
}

function ScanStep({ setup, qrCodeSvg, secret }: MfaSetupCardProps) {
    const { t } = useTranslation('account')

    return (
        <div className="d-flex gap-3">
            <div className="step-badge step-badge-active">1</div>
            <div className="flex-grow-1">
                <h6 className="mb-2">{t('mfa.scanQrCode')}</h6>
                {setup.step === 1 ? (
                    <>
                        <p className="text-ava-muted small mb-3">{t('mfa.scanQrCodeStep1Hint')}</p>
                        <button type="button" className="btn btn-primary" onClick={setup.startSetup}>
                            {t('mfa.startSetup')}
                        </button>
                    </>
                ) : (
                    <>
                        <p className="text-ava-muted small mb-3">{t('mfa.scanQrCodeStep2Hint')}</p>
                        <QrCodePanel qrCodeSvg={qrCodeSvg} secret={secret} onCopySecret={setup.copySecret} />
                    </>
                )}
            </div>
        </div>
    )
}

function VerifyStep({ setup }: { setup: MfaSetup }) {
    const { t } = useTranslation('account')

    return (
        <div className="d-flex gap-3">
            <div className="step-badge step-badge-pending">2</div>
            <div className="flex-grow-1">
                <h6 className="mb-2">{t('mfa.verifyConnection')}</h6>
                <p className="text-ava-muted small mb-3">{t('mfa.verifyConnectionHint')}</p>
                <OtpCodeForm form={setup.confirmForm} onSubmit={setup.confirmEnable} buttonClassName="btn btn-primary">
                    <i className="bi bi-unlock me-1" />
                    {t('mfa.enableTwoFactor')}
                </OtpCodeForm>
            </div>
        </div>
    )
}

export default function MfaSetupCard({ setup, qrCodeSvg, secret }: MfaSetupCardProps) {
    const { t } = useTranslation('account')

    return (
        <div className="ava-card">
            <div className="card-accent card-accent-primary" />
            <div className="p-4 border-bottom">
                <h5 className="mb-2">{t('mfa.configureTitle')}</h5>
                <p className="text-ava-muted small mb-0">{t('mfa.configureSubtitle')}</p>
            </div>

            <div className="p-4 d-flex flex-column gap-4">
                <ScanStep setup={setup} qrCodeSvg={qrCodeSvg} secret={secret} />
                {setup.step === 2 && <VerifyStep setup={setup} />}
            </div>
        </div>
    )
}
