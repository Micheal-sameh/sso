import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import AccountDetails from '@/components/account/AccountDetails'
import ChangePasswordModal from '@/components/account/ChangePasswordModal'
import ProfileHeaderCard, { ProfileNotices } from '@/components/account/ProfileHeaderCard'
import { ConnectedAppsPanel, SecurityPanel } from '@/components/account/ProfileSidePanels'
import AppLayout from '@/components/layouts/AppLayout'
import type { User } from '@/types'

interface ShowProps {
    user: User
    connectedApps: string[]
}

export default function Show({ user, connectedApps }: ShowProps) {
    const { t } = useTranslation('account')
    const [showPasswordModal, setShowPasswordModal] = useState(false)

    return (
        <AppLayout title={t('profile.title')}>
            <ProfileNotices user={user} />

            <ProfileHeaderCard user={user} />

            <div className="section-heading">
                <div>
                    <span className="eyebrow">{t('profile.membershipCode')}</span>
                    <h5 className="mb-0">{t('profile.accountDetails')}</h5>
                </div>
                <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => setShowPasswordModal(true)}>
                    <i className="bi bi-shield-lock me-1" />
                    {t('profile.changePassword')}
                </button>
            </div>
            <div className="row g-3">
                <div className="col-lg-8">
                    <AccountDetails user={user} />
                </div>

                <aside className="col-lg-4 d-flex flex-column gap-3">
                    <SecurityPanel mfaEnabled={user.mfa_enabled} />
                    <ConnectedAppsPanel connectedApps={connectedApps} />
                </aside>
            </div>

            <div className="app-requesting-banner mt-3 d-flex align-items-start gap-2">
                <i className="bi bi-info-circle mt-1" />
                <span>{t('profile.managedByChurchSecretary')}</span>
            </div>

            {showPasswordModal && <ChangePasswordModal mfaEnabled={user.mfa_enabled} onClose={() => setShowPasswordModal(false)} />}
        </AppLayout>
    )
}
