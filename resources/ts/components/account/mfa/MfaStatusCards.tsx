import { useTranslation } from 'react-i18next'
import StatusBadge from '@/components/shared/StatusBadge'
import type { RecoveryCodesState } from './useMfa'

export function MfaStatusCard({ enabled }: { enabled: boolean }) {
    const { t } = useTranslation('account')

    return (
        <div className="ava-card">
            <div className="card-accent card-accent-secondary" />
            <div className="p-4">
                <div className="d-flex align-items-center justify-content-between mb-3">
                    <span className="fw-semibold">
                        <i className="bi bi-patch-check-fill text-ava-secondary me-2" />
                        {t('mfa.status')}
                    </span>
                    <StatusBadge status={enabled ? 'enabled' : 'disabled'} />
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
    )
}

interface RecoveryCodesCardProps {
    codes: string[]
    state: RecoveryCodesState
}

export function RecoveryCodesCard({ codes, state }: RecoveryCodesCardProps) {
    const { t } = useTranslation('account')
    const { revealed, toggleRevealed, regenerate } = state

    return (
        <div className="ava-card">
            <div className="p-4">
                <div className="d-flex align-items-center gap-2 mb-3">
                    <i className="bi bi-receipt text-ava-muted" />
                    <span className="fw-semibold">{t('mfa.recoveryCodes')}</span>
                </div>
                <p className="text-ava-muted small">{t('mfa.recoveryCodesHint')}</p>
                <div className="row row-cols-2 g-2 mb-3">
                    {codes.map((code) => (
                        <div key={code} className="col">
                            <div className={`recovery-code-box ${revealed ? '' : 'recovery-codes-blurred'}`}>{code}</div>
                        </div>
                    ))}
                </div>
                <div className="d-flex gap-2">
                    <button type="button" className="btn btn-sm btn-outline-primary flex-grow-1" onClick={toggleRevealed}>
                        <i className={`bi ${revealed ? 'bi-eye-slash' : 'bi-eye'} me-1`} />
                        {revealed ? t('mfa.hide') : t('mfa.reveal')}
                    </button>
                    <button type="button" className="btn btn-sm btn-outline-primary flex-grow-1" onClick={regenerate}>
                        <i className="bi bi-arrow-clockwise me-1" />
                        {t('mfa.regenerate')}
                    </button>
                </div>
            </div>
        </div>
    )
}
