import { Link, usePage } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import type { SharedProps } from '@/types'

/** Two-factor status with a link to the security page. */
export function SecurityPanel({ mfaEnabled }: { mfaEnabled: boolean }) {
    const { t } = useTranslation('account')
    const { t: tc } = useTranslation('common')
    const mfaStatus = mfaEnabled ? t('profile.enabled') : t('profile.disabled')

    return (
        <section className="panel">
            <div className={`${mfaEnabled ? 'confirm-icon' : 'danger-icon'} mb-3`}>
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
    )
}

/** The names of the apps this account has used, with a link to manage them. */
export function ConnectedAppsPanel({ connectedApps }: { connectedApps: string[] }) {
    const { t: tc } = useTranslation('common')
    // The manage page is dashboard-only; a plain "user" account would be signed out by it.
    const canManage = usePage<SharedProps>().props.auth.user?.role !== 'user'

    return (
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
            {canManage && (
                <Link href="/account/apps" className="btn btn-outline-primary w-100 mt-3">
                    {tc('nav.connectedApps')}
                </Link>
            )}
        </section>
    )
}

export interface AccountService {
    id: number
    name: string
    role: 'servant' | 'student'
}

/** The services the user is in, with their role in each. */
export function ServicesPanel({ services }: { services: AccountService[] }) {
    const { t } = useTranslation('account')

    return (
        <section className="panel">
            <div className="status-row">
                <h2 className="panel-title">{t('profile.services')}</h2>
                <i className="bi bi-journal-bookmark text-ava-muted" aria-hidden="true" />
            </div>
            {services.length > 0 ? (
                <ul className="list-unstyled mt-3 mb-0">
                    {services.map((service) => (
                        <li key={service.id} className="d-flex align-items-center justify-content-between gap-2 py-2 border-top">
                            <span className="fw-semibold text-truncate">{service.name}</span>
                            <span className="role-chip">{t(`profile.serviceRoles.${service.role}`)}</span>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="text-ava-muted small mt-3 mb-0">{t('profile.noServices')}</p>
            )}
        </section>
    )
}
