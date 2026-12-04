import { useState } from 'react'
import { Link } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import AccountDetails from '@/components/account/AccountDetails'
import ChangePasswordModal from '@/components/account/ChangePasswordModal'
import AppLayout from '@/components/layouts/AppLayout'
import AvatarInitials from '@/components/shared/AvatarInitials'
import RoleChip from '@/components/shared/RoleChip'
import StatusBadge from '@/components/shared/StatusBadge'
import { isBirthdayToday } from '@/lib/date'
import type { User } from '@/types'

interface ShowProps {
    user: User
    connectedApps: string[]
}

export default function Show({ user, connectedApps }: ShowProps) {
    const { t } = useTranslation('account')
    const { t: tc } = useTranslation('common')
    const [showPasswordModal, setShowPasswordModal] = useState(false)
    const isBirthday = isBirthdayToday(user.date_of_birth)
    const mfaStatus = user.mfa_enabled ? t('profile.enabled') : t('profile.disabled')

    return (
        <AppLayout title={t('profile.title')}>
            {user.requires_data_update && (
                <div className="ava-card mb-4 p-3 d-flex align-items-start gap-2 border-warning">
                    <i className="bi bi-exclamation-triangle text-warning mt-1" />
                    <span>{t('profile.requiresDataUpdate')}</span>
                </div>
            )}

            {isBirthday && (
                <div className="ava-card mb-4 p-3 d-flex align-items-center gap-2">
                    <i className="bi bi-balloon-heart-fill text-ava-primary fs-4" />
                    <span className="fw-semibold">🎉 {t('profile.happyBirthday', { name: user.name })}</span>
                </div>
            )}

            <div className="ava-card mb-4">
                <div className="card-accent card-accent-primary" />
                <div className="p-4 d-flex flex-column flex-sm-row align-items-sm-center gap-3">
                    {user.avatar ? (
                        <img
                            src={user.avatar}
                            alt={user.name}
                            width={72}
                            height={72}
                            className="rounded-circle object-fit-cover"
                        />
                    ) : (
                        <AvatarInitials name={user.name} size={72} />
                    )}
                    <div className="min-w-0">
                        <span className="eyebrow">{user.membership_code.toUpperCase()}</span>
                        <h4 className="mb-2">{user.name}</h4>
                        <div className="d-flex flex-wrap gap-2">
                            <RoleChip role={user.role} />
                            <StatusBadge status={user.is_active ? 'active' : 'revoked'} />
                            {user.groups.map((group) => (
                                <span key={group.id} className="scope-chip">
                                    {group.name}
                                </span>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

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
                    <section className="panel">
                        <div className={`${user.mfa_enabled ? 'confirm-icon' : 'danger-icon'} mb-3`}>
                            <i className="bi bi-shield-check" />
                        </div>
                        <h2 className="panel-title mb-2">{tc('nav.security')}</h2>
                        <p className="text-ava-muted small mb-3">
                            {t('profile.twoFactorAuthentication')}: {mfaStatus}
                        </p>
                        <Link href="/account/mfa" className="btn btn-outline-primary w-100">
                            {tc('nav.security')}
                        </Link>
                    </section>
                    <section className="panel">
                        <div className="status-row">
                            <h2 className="panel-title">{tc('nav.connectedApps')}</h2>
                            <i className="bi bi-grid text-ava-muted" />
                        </div>
                        {connectedApps.length > 0 ? (
                            <ul className="list-unstyled mt-3 mb-0">
                                {connectedApps.map((name) => (
                                    <li key={name} className="d-flex align-items-center gap-2 py-2 border-top">
                                        <span className="app-card-logo app-card-logo-fallback app-card-logo-sm">
                                            {name.slice(0, 2).toUpperCase()}
                                        </span>
                                        <span className="fw-semibold text-truncate">{name}</span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-ava-muted small mt-3 mb-0">{tc('welcome.noApps')}</p>
                        )}
                        <Link href="/account/apps" className="btn btn-outline-primary w-100 mt-3">
                            {tc('nav.connectedApps')}
                        </Link>
                    </section>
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
