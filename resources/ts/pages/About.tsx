import { Link, usePage } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import PublicLayout from '@/shared/layouts/PublicLayout'
import FeatureCard from '@/shared/ui/FeatureCard'
import HeroImage from '@/shared/ui/HeroImage'
import PartnersBanner from '@/shared/ui/PartnersBanner'
import type { SharedProps } from '@/types'

const POINTS = [
    { key: 'oneAccount', icon: 'bi-person-badge' },
    { key: 'secure', icon: 'bi-shield-lock' },
    { key: 'access', icon: 'bi-grid' },
] as const

const SERVICES = ['arcdb', 'kenisty', 'rashiRafi', 'tegi', 'eftekad', 'finance', 'odoo'] as const

export default function About() {
    const { t } = useTranslation('common')
    const user = usePage<SharedProps>().props.auth.user

    return (
        <PublicLayout>
            <section className="container home-hero pt-4 pt-lg-5 pb-4">
                <div className="home-hero-copy">
                    <span className="eyebrow">{t('about.eyebrow')}</span>
                    <h1 className="home-hero-title">{t('about.title')}</h1>
                    <p className="home-hero-text">{t('about.intro')}</p>
                    <Link href={user ? '/' : '/login'} className="btn btn-primary btn-lg">
                        {user ? t('about.goHome') : t('welcome.signInToYourAccount')}
                    </Link>
                </div>
                <HeroImage alt={t('about.title')} sizes="(min-width: 992px) 560px, 100vw" className="home-hero-image" />
            </section>

            <section className="container about-page pb-5">
                <div className="row g-3 mb-5">
                    {POINTS.map(({ key, icon }, index) => (
                        <div key={key} className="col-md-4">
                            <FeatureCard
                                className="h-100 about-point"
                                icon={icon}
                                title={t(`about.points.${key}.title`)}
                                description={t(`about.points.${key}.description`)}
                            />
                            <span className="about-point-index" aria-hidden="true">0{index + 1}</span>
                        </div>
                    ))}
                </div>

                <div className="about-services-card">
                    <div className="mb-3">
                        <h2 className="h4 mb-1">{t('about.servicesTitle')}</h2>
                        <p className="text-ava-muted mb-0">{t('about.servicesDescription')}</p>
                    </div>
                    <PartnersBanner sizes="(min-width: 920px) 880px, 100vw" className="mb-3" />
                    <ul className="about-services">
                        {SERVICES.map((key) => (
                            <li key={key}>{t(`about.services.${key}`)}</li>
                        ))}
                    </ul>
                </div>

                <div className="about-closing">
                    <div className="min-w-0">
                        <h2 className="h4 mb-1">{t('about.builtByTitle')}</h2>
                        <p className="mb-0">{t('about.builtBy')}</p>
                    </div>
                    <Link href={user ? '/' : '/login'} className="btn btn-light text-nowrap">
                        {user ? t('about.goHome') : t('welcome.signInToYourAccount')}
                        <i className="bi bi-arrow-right ms-2" aria-hidden="true" />
                    </Link>
                </div>
            </section>
        </PublicLayout>
    )
}
