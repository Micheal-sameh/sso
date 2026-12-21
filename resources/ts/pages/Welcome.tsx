import { Link, usePage } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import PublicLayout from '@/shared/layouts/PublicLayout'
import AppCard from '@/shared/ui/AppCard'
import FeatureCard from '@/shared/ui/FeatureCard'
import HeroImage from '@/shared/ui/HeroImage'
import PartnersBanner from '@/shared/ui/PartnersBanner'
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
            <section className="container home-hero pt-4 pt-lg-5 pb-4">
                <div className="home-hero-copy">
                    <span className="eyebrow">{t('welcome.eyebrow')}</span>
                    <h1 className="home-hero-title">{t('welcome.heroTitle')}</h1>
                    <p className="home-hero-text">{t('welcome.heroDescription')}</p>
                    <div className="d-flex gap-2 flex-wrap">
                        {!user && (
                            <Link href="/login" className="btn btn-primary btn-lg">
                                {t('welcome.signInToYourAccount')}
                            </Link>
                        )}
                        <a href="#features" className={`btn btn-lg ${user ? 'btn-primary' : 'btn-outline-primary'}`}>
                            {t('welcome.learnMore')}
                        </a>
                    </div>
                </div>
                <HeroImage alt={t('welcome.heroTitle')} sizes="(min-width: 992px) 560px, 100vw" className="home-hero-image" />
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
                            <FeatureCard
                                icon={FEATURE_ICONS[key]}
                                title={t(`welcome.features.${key}.title`)}
                                description={t(`welcome.features.${key}.description`)}
                            />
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
