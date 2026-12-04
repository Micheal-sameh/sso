import { useTranslation } from 'react-i18next'
import MfaSetupCard from '@/components/account/mfa/MfaSetupCard'
import { MfaStatusCard, RecoveryCodesCard } from '@/components/account/mfa/MfaStatusCards'
import OtpCodeForm from '@/components/account/mfa/OtpCodeForm'
import { useMfaDisable, useMfaSetup, useRecoveryCodes } from '@/components/account/mfa/useMfa'
import AppLayout from '@/components/layouts/AppLayout'
import type { UserMfa } from '@/types'

interface MfaProps {
    mfa: UserMfa | null
    qrCodeSvg?: string
    secret?: string
    recoveryCodes?: string[] | null
}

export default function Mfa({ mfa, qrCodeSvg, secret, recoveryCodes }: MfaProps) {
    const { t } = useTranslation('account')
    // State lives here, not in the conditionally rendered cards, so it survives them unmounting.
    const setup = useMfaSetup(qrCodeSvg, secret)
    const { disableForm, disable } = useMfaDisable()
    const recovery = useRecoveryCodes()

    return (
        <AppLayout title={t('mfa.title')}>
            <p className="text-ava-muted mb-4">{t('mfa.subtitle')}</p>

            <div className="row g-4">
                <div className="col-lg-4 d-flex flex-column gap-4">
                    <MfaStatusCard enabled={Boolean(mfa?.is_enabled)} />
                    {recoveryCodes && <RecoveryCodesCard codes={recoveryCodes} state={recovery} />}
                </div>

                <div className="col-lg-8">
                    {!mfa?.is_enabled && <MfaSetupCard setup={setup} qrCodeSvg={qrCodeSvg} secret={secret} />}

                    {mfa?.is_enabled && (
                        <div className="ava-card">
                            <div className="card-accent card-accent-primary" />
                            <div className="p-4">
                                <h5 className="mb-2">{t('mfa.disableTitle')}</h5>
                                <p className="text-ava-muted small mb-3">{t('mfa.disableSubtitle')}</p>
                                <OtpCodeForm form={disableForm} onSubmit={disable} buttonClassName="btn btn-outline-primary">
                                    {t('mfa.disable2fa')}
                                </OtpCodeForm>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    )
}
