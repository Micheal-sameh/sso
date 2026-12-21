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
}

export default function Mfa({ mfa, qrCodeSvg, secret, recoveryCodes, passkeys }: MfaProps) {
    const { t } = useTranslation('account')
    // State lives here, not in the conditionally rendered cards, so it survives them unmounting.
    const setup = useMfaSetup(qrCodeSvg, secret)
    const { disableForm, disable } = useMfaDisable()
    const recovery = useRecoveryCodes()

    return (
        <AppLayout title={t('mfa.title')}>
            <p className="text-ava-muted mb-4">{t('mfa.subtitle')}</p>

            <MfaStatusCard enabled={Boolean(mfa?.is_enabled)} passkeyCount={passkeys.length} />

            <div className="row g-4 mt-0">
                <div className="col-lg-7">
                    {!mfa?.is_enabled && <MfaSetupCard setup={setup} qrCodeSvg={qrCodeSvg} secret={secret} />}

                    {mfa?.is_enabled && (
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
