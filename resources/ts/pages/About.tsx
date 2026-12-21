import { Link, usePage } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import PublicLayout from '@/shared/layouts/PublicLayout'
import FeatureCard from '@/shared/ui/FeatureCard'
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
            <section className="container about-page py-4 py-md-5">
                <header className="about-hero">
                    <span className="eyebrow">{t('about.eyebrow')}</span>
                    <h1 className="about-hero-title">{t('about.title')}</h1>
                    <p className="about-hero-text">{t('about.intro')}</p>
                </header>

                <div className="row g-3 mb-5">
                    {POINTS.map(({ key, icon }) => (
                        <div key={key} className="col-md-4">
                            <FeatureCard
                                className="h-100"
                                icon={icon}
                                title={t(`about.points.${key}.title`)}
                                description={t(`about.points.${key}.description`)}
                            />
                        </div>
                    ))}
                </div>

                <h2 className="h4 mb-2">{t('about.servicesTitle')}</h2>
                <p className="text-ava-muted mb-3">{t('about.servicesDescription')}</p>
                <PartnersBanner sizes="(min-width: 920px) 880px, 100vw" className="mb-3" />
                <ul className="about-services mb-5">
                    {SERVICES.map((key) => (
                        <li key={key}>{t(`about.services.${key}`)}</li>
                    ))}
                </ul>

                <h2 className="h4 mb-2">{t('about.builtByTitle')}</h2>
                <p className="text-ava-muted mb-5">{t('about.builtBy')}</p>

                <div className="about-cta">
                    {user ? (
                        <Link href="/" className="btn btn-primary">
                            {t('about.goHome')}
                        </Link>
                    ) : (
                        <Link href="/login" className="btn btn-primary">
                            {t('welcome.signInToYourAccount')}
                        </Link>
                    )}
                </div>
            </section>
        </PublicLayout>
    )
}
