import { Link, usePage } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import PublicLayout from '@/components/layouts/PublicLayout'
import PartnersBanner from '@/components/shared/PartnersBanner'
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
                <span className="eyebrow">{t('about.eyebrow')}</span>
                <h1 className="h2 mt-1 mb-3">{t('about.title')}</h1>
                <p className="text-ava-muted lead mb-5">{t('about.intro')}</p>

                <div className="row g-3 mb-5">
                    {POINTS.map(({ key, icon }) => (
                        <div key={key} className="col-md-4">
                            <div className="feature-card h-100">
                                <div className="icon-tile text-ava-secondary mb-3">
                                    <i className={`bi ${icon}`} />
                                </div>
                                <h5 className="mb-2">{t(`about.points.${key}.title`)}</h5>
                                <p className="text-ava-muted small mb-0">{t(`about.points.${key}.description`)}</p>
                            </div>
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

                <div className="d-flex gap-2 flex-wrap">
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
