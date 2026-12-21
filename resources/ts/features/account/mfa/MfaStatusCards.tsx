import { useTranslation } from 'react-i18next'
import StatusBadge from '@/shared/ui/StatusBadge'
import type { RecoveryCodesState } from './useMfa'

/** The top of the security page: is the account protected, and by which methods. */
export function MfaStatusCard({ enabled, passkeyCount, byEmail = false }: { enabled: boolean; passkeyCount: number; byEmail?: boolean }) {
    const { t } = useTranslation('account')

    return (
        <section className={`ava-card security-overview ${enabled ? 'is-protected' : 'is-open'}`} aria-labelledby="security-overview-title">
            <div className="security-overview-icon" aria-hidden="true">
                <i className={`bi ${enabled ? 'bi-shield-fill-check' : 'bi-shield-exclamation'}`} />
            </div>
            <div className="min-w-0 flex-grow-1">
                <h2 id="security-overview-title" className="security-overview-title">
                    {enabled ? t('mfa.protectedTitle') : t('mfa.unprotectedTitle')}
                </h2>
                <p className="text-ava-muted mb-0">{enabled ? t('mfa.protectedBody') : t('mfa.unprotectedBody')}</p>
            </div>
            <ul className="security-methods">
                <li className={enabled ? 'is-on' : undefined}>
                    <i className={`bi ${enabled ? 'bi-check-circle-fill' : 'bi-circle'}`} aria-hidden="true" />
                    {byEmail ? t('mfa.emailCode') : t('mfa.authenticatorApp')}
                    <StatusBadge status={enabled ? 'enabled' : 'disabled'} />
                </li>
                <li className={passkeyCount > 0 ? 'is-on' : undefined}>
                    <i className={`bi ${passkeyCount > 0 ? 'bi-check-circle-fill' : 'bi-circle'}`} aria-hidden="true" />
                    {t('passkeys.title')}
                    <span className="text-ava-muted">{t('mfa.passkeyCount', { count: passkeyCount })}</span>
                </li>
            </ul>
        </section>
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
