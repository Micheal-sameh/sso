import { useState } from 'react'
import type { FormEvent } from 'react'
import { router, useForm } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import AppLayout from '@/components/layouts/AppLayout'
import OtpInput from '@/components/shared/OtpInput'
import StatusBadge from '@/components/shared/StatusBadge'
import type { UserMfa } from '@/types'

interface MfaProps {
    mfa: UserMfa | null
    qrCodeSvg?: string
    secret?: string
    recoveryCodes?: string[] | null
}

/**
 * Show the QR code through <img> rather than injecting the markup: an SVG
 * loaded as an image can never run scripts or event handlers. The backend
 * returns raw SVG (Bacon) or an image data URI (other renderers).
 */
function qrCodeSrc(qrCode: string): string {
    return qrCode.startsWith('data:image/') ? qrCode : `data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrCode)}`
}

export default function Mfa({ mfa, qrCodeSvg, secret, recoveryCodes }: MfaProps) {
    const { t } = useTranslation('account')
    const [step, setStep] = useState<1 | 2>(qrCodeSvg ? 2 : 1)
    const [revealed, setRevealed] = useState(false)

    const confirmForm = useForm({ code: '' })
    const disableForm = useForm({ code: '' })

    const startSetup = () => {
        router.post('/account/mfa/enable', {}, { onSuccess: () => setStep(2) })
    }

    const confirmEnable = (e: FormEvent) => {
        e.preventDefault()
        confirmForm.post('/account/mfa/confirm')
    }

    const disable = (e: FormEvent) => {
        e.preventDefault()
        disableForm.post('/account/mfa/disable')
    }

    const regenerate = () => {
        router.post('/account/mfa/regenerate')
    }

    const copySecret = () => {
        if (secret) {
            navigator.clipboard.writeText(secret)
        }
    }

    return (
        <AppLayout title={t('mfa.title')}>
            <p className="text-ava-muted mb-4">{t('mfa.subtitle')}</p>

            <div className="row g-4">
                <div className="col-lg-4 d-flex flex-column gap-4">
                    <div className="ava-card">
                        <div className="card-accent card-accent-secondary" />
                        <div className="p-4">
                            <div className="d-flex align-items-center justify-content-between mb-3">
                                <span className="fw-semibold">
                                    <i className="bi bi-patch-check-fill text-ava-secondary me-2" />
                                    {t('mfa.status')}
                                </span>
                                <StatusBadge status={mfa?.is_enabled ? 'enabled' : 'disabled'} />
                            </div>
                            <p className="text-ava-muted small">{t('mfa.statusDescription')}</p>
                            <div className="d-flex align-items-start gap-2 bg-light rounded p-3 border">
                                <i className="bi bi-phone text-ava-muted mt-1" />
                                <div>
                                    <p className="fw-semibold small mb-1">{t('mfa.authenticatorApp')}</p>
                                    <p className="text-ava-muted small mb-0">{t('mfa.authenticatorAppHint')}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {recoveryCodes && (
                        <div className="ava-card">
                            <div className="p-4">
                                <div className="d-flex align-items-center gap-2 mb-3">
                                    <i className="bi bi-receipt text-ava-muted" />
                                    <span className="fw-semibold">{t('mfa.recoveryCodes')}</span>
                                </div>
                                <p className="text-ava-muted small">{t('mfa.recoveryCodesHint')}</p>
                                <div className="row row-cols-2 g-2 mb-3">
                                    {recoveryCodes.map((code) => (
                                        <div key={code} className="col">
                                            <div className={`recovery-code-box ${revealed ? '' : 'recovery-codes-blurred'}`}>
                                                {code}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <div className="d-flex gap-2">
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-outline-primary flex-grow-1"
                                        onClick={() => setRevealed(!revealed)}
                                    >
                                        <i className={`bi ${revealed ? 'bi-eye-slash' : 'bi-eye'} me-1`} />
                                        {revealed ? t('mfa.hide') : t('mfa.reveal')}
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-outline-primary flex-grow-1"
                                        onClick={regenerate}
                                    >
                                        <i className="bi bi-arrow-clockwise me-1" />
                                        {t('mfa.regenerate')}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <div className="col-lg-8">
                    {!mfa?.is_enabled && (
                        <div className="ava-card">
                            <div className="card-accent card-accent-primary" />
                            <div className="p-4 border-bottom">
                                <h5 className="mb-2">{t('mfa.configureTitle')}</h5>
                                <p className="text-ava-muted small mb-0">{t('mfa.configureSubtitle')}</p>
                            </div>

                            <div className="p-4 d-flex flex-column gap-4">
                                <div className="d-flex gap-3">
                                    <div className="step-badge step-badge-active">1</div>
                                    <div className="flex-grow-1">
                                        <h6 className="mb-2">{t('mfa.scanQrCode')}</h6>
                                        {step === 1 ? (
                                            <>
                                                <p className="text-ava-muted small mb-3">{t('mfa.scanQrCodeStep1Hint')}</p>
                                                <button type="button" className="btn btn-primary" onClick={startSetup}>
                                                    {t('mfa.startSetup')}
                                                </button>
                                            </>
                                        ) : (
                                            <>
                                                <p className="text-ava-muted small mb-3">{t('mfa.scanQrCodeStep2Hint')}</p>
                                                <div className="d-flex flex-column flex-sm-row gap-4 align-items-center align-items-sm-start bg-light rounded p-3 border">
                                                    {qrCodeSvg && (
                                                        <img
                                                            src={qrCodeSrc(qrCodeSvg)}
                                                            alt={t('mfa.scanQrCode')}
                                                            width={200}
                                                            height={200}
                                                        />
                                                    )}
                                                    <div className="flex-grow-1 w-100">
                                                        <p className="small fw-semibold mb-1">{t('mfa.cantScan')}</p>
                                                        <p className="text-ava-muted small mb-2">{t('mfa.enterSetupKeyManually')}</p>
                                                        <div className="input-group">
                                                            <input
                                                                type="text"
                                                                readOnly
                                                                className="form-control font-monospace small"
                                                                value={secret ?? ''}
                                                            />
                                                            <button
                                                                type="button"
                                                                className="btn btn-outline-primary"
                                                                title={t('mfa.copyToClipboard')}
                                                                onClick={copySecret}
                                                            >
                                                                <i className="bi bi-clipboard" />
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </div>

                                {step === 2 && (
                                    <div className="d-flex gap-3">
                                        <div className="step-badge step-badge-pending">2</div>
                                        <div className="flex-grow-1">
                                            <h6 className="mb-2">{t('mfa.verifyConnection')}</h6>
                                            <p className="text-ava-muted small mb-3">{t('mfa.verifyConnectionHint')}</p>
                                            <form onSubmit={confirmEnable}>
                                                <div className="mb-3">
                                                    <OtpInput
                                                        value={confirmForm.data.code}
                                                        onChange={(code) => confirmForm.setData('code', code)}
                                                    />
                                                </div>
                                                {confirmForm.errors.code && (
                                                    <div className="text-danger small mb-3">{confirmForm.errors.code}</div>
                                                )}
                                                <button
                                                    type="submit"
                                                    className="btn btn-primary"
                                                    disabled={confirmForm.processing}
                                                >
                                                    <i className="bi bi-unlock me-1" />
                                                    {t('mfa.enableTwoFactor')}
                                                </button>
                                            </form>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {mfa?.is_enabled && (
                        <div className="ava-card">
                            <div className="card-accent card-accent-primary" />
                            <div className="p-4">
                                <h5 className="mb-2">{t('mfa.disableTitle')}</h5>
                                <p className="text-ava-muted small mb-3">{t('mfa.disableSubtitle')}</p>
                                <form onSubmit={disable}>
                                    <div className="mb-3">
                                        <OtpInput
                                            value={disableForm.data.code}
                                            onChange={(code) => disableForm.setData('code', code)}
                                        />
                                    </div>
                                    {disableForm.errors.code && (
                                        <div className="text-danger small mb-3">{disableForm.errors.code}</div>
                                    )}
                                    <button type="submit" className="btn btn-outline-primary" disabled={disableForm.processing}>
                                        {t('mfa.disable2fa')}
                                    </button>
                                </form>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    )
}
