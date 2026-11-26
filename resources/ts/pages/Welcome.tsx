import { Link, usePage } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import PublicLayout from '@/components/layouts/PublicLayout'
import AppCard from '@/components/shared/AppCard'
import HeroImage from '@/components/shared/HeroImage'
import PartnersBanner from '@/components/shared/PartnersBanner'
import type { SharedProps } from '@/types'

const FEATURE_KEYS = ['sso', 'mfa', 'directory', 'accessControl', 'recovery', 'integrations'] as const

const FEATURE_ICONS: Record<(typeof FEATURE_KEYS)[number], string> = {
    sso: 'bi-shield-lock',
    mfa: 'bi-phone',
    directory: 'bi-people',
    accessControl: 'bi-key',
    recovery: 'bi-clock-history',
    integrations: 'bi-diagram-3',
}

interface AccessibleApp {
    id: string
    name: string
    logo: string | null
    url: string
}

export default function Welcome({ apps = [] }: { apps?: AccessibleApp[] }) {
    const { t } = useTranslation('common')
    const user = usePage<SharedProps>().props.auth.user

    return (
        <PublicLayout>
            <section className="container pt-4 pt-md-5 pb-4">
                <HeroImage alt={t('welcome.heroTitle')} sizes="(min-width: 920px) 880px, 100vw" className="hero-image-md" />
                <div className="d-flex gap-2 flex-wrap justify-content-center mt-3">
                    {!user && (
                        <Link href="/login" className="btn btn-primary">
                            {t('welcome.signInToYourAccount')}
                        </Link>
                    )}
                    <a href="#features" className="btn btn-outline-primary">
                        {t('welcome.learnMore')}
                    </a>
                </div>
            </section>

            {user && (
                <section className="container pb-4">
                    <h5 className="mb-3">{t('welcome.yourApps')}</h5>
                    {apps.length === 0 ? (
                        <p className="text-ava-muted">{t('welcome.noApps')}</p>
                    ) : (
                        <div className="row g-3">
                            {apps.map((app) => (
                                <div key={app.id} className="col-sm-6 col-lg-4">
                                    <AppCard app={app} />
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            )}

            <section id="features" className="container py-5">
                <div className="row g-4">
                    {FEATURE_KEYS.map((key) => (
                        <div key={key} className="col-md-6 col-lg-4">
                            <div className="feature-card">
                                <div className="icon-tile text-ava-secondary mb-3">
                                    <i className={`bi ${FEATURE_ICONS[key]}`} />
                                </div>
                                <h5 className="mb-2">{t(`welcome.features.${key}.title`)}</h5>
                                <p className="text-ava-muted small mb-0">{t(`welcome.features.${key}.description`)}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            <section className="container pb-5">
                <PartnersBanner sizes="(min-width: 920px) 880px, 100vw" />
            </section>
        </PublicLayout>
    )
}
