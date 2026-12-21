import { useTranslation } from 'react-i18next'
import { AccountDetails, ChangePasswordModal, ProfileHeaderCard, ProfileNotices, ConnectedAppsPanel, SecurityPanel, ServicesPanel } from '@/features/account'
import { useDisclosure } from '@/lib/useDisclosure'
import AppLayout from '@/shared/layouts/AppLayout'
import type { AccountService } from '@/features/account'
import type { User } from '@/types'

interface ShowProps {
    user: User
    connectedApps: string[]
    services: AccountService[]
}

export default function Show({ user, connectedApps, services }: ShowProps) {
    const { t } = useTranslation('account')
    const passwordModal = useDisclosure()

    return (
        <AppLayout title={t('profile.title')}>
            <ProfileNotices user={user} />

            <ProfileHeaderCard
                user={user}
                action={
                    <button type="button" className="btn btn-outline-primary btn-sm text-nowrap" onClick={passwordModal.open}>
                        <i className="bi bi-shield-lock me-1" />
                        {t('profile.changePassword')}
                    </button>
                }
            />

            <div className="row g-4">
                <div className="col-lg-8">
                    <AccountDetails user={user} />
                </div>

                <aside className="col-lg-4 d-flex flex-column gap-3">
                    <SecurityPanel mfaEnabled={user.mfa_enabled} />
                    <ServicesPanel services={services} />
                    <ConnectedAppsPanel connectedApps={connectedApps} />
                </aside>
            </div>

            <div className="app-requesting-banner mt-3 d-flex align-items-start gap-2">
                <i className="bi bi-info-circle mt-1" />
                <span>{t('profile.managedByChurchSecretary')}</span>
            </div>

            {passwordModal.isOpen && <ChangePasswordModal mfaEnabled={user.mfa_enabled} onClose={passwordModal.close} />}
        </AppLayout>
    )
}
