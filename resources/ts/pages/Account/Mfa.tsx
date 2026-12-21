import { useTranslation } from 'react-i18next'
import { PasskeysCard, MfaSetupCard, MfaStatusCard, RecoveryCodesCard, OtpCodeForm, useMfaDisable, useMfaSetup, useRecoveryCodes } from '@/features/account'
import AppLayout from '@/shared/layouts/AppLayout'
import type { PasskeySummary, UserMfa } from '@/types'

interface MfaProps {
    mfa: UserMfa | null
    qrCodeSvg?: string
    secret?: string
    recoveryCodes?: string[] | null
    passkeys: PasskeySummary[]
    method: 'authenticator' | 'email'
    emailHint: string | null
}

export default function Mfa({ mfa, qrCodeSvg, secret, recoveryCodes, passkeys, method, emailHint }: MfaProps) {
    const { t } = useTranslation('account')
    // State lives here, not in the conditionally rendered cards, so it survives them unmounting.
    const setup = useMfaSetup(qrCodeSvg, secret)
    const { disableForm, disable } = useMfaDisable()
    const recovery = useRecoveryCodes()
    const byEmail = method === 'email'

    return (
        <AppLayout title={t('mfa.title')}>
            <p className="text-ava-muted mb-4">{t('mfa.subtitle')}</p>

            <MfaStatusCard enabled={byEmail || Boolean(mfa?.is_enabled)} byEmail={byEmail} passkeyCount={passkeys.length} />

            <div className="row g-4 mt-0">
                <div className="col-lg-7">
                    {byEmail && (
                        <div className="ava-card">
                            <div className="p-4">
                                <div className="d-flex align-items-center gap-2 mb-2">
                                    <i className="bi bi-envelope-check text-ava-muted" />
                                    <span className="fw-semibold">{t('mfa.emailMethodTitle')}</span>
                                </div>
                                <p className="text-ava-muted small mb-0">{t('mfa.emailMethodBody', { email: emailHint })}</p>
                            </div>
                        </div>
                    )}

                    {!byEmail && !mfa?.is_enabled && <MfaSetupCard setup={setup} qrCodeSvg={qrCodeSvg} secret={secret} />}

                    {!byEmail && mfa?.is_enabled && (
                        <div className="ava-card danger-zone">
                            <div className="p-4">
                                <h5 className="mb-2">{t('mfa.disableTitle')}</h5>
                                <p className="text-ava-muted small mb-3">{t('mfa.disableSubtitle')}</p>
                                <OtpCodeForm form={disableForm} onSubmit={disable} />
                            </div>
                        </div>
                    )}
                </div>

                <div className="col-lg-5 d-flex flex-column gap-4">
                    <PasskeysCard passkeys={passkeys} />
                    {recoveryCodes && <RecoveryCodesCard codes={recoveryCodes} state={recovery} />}
                </div>
            </div>
        </AppLayout>
    )
}
