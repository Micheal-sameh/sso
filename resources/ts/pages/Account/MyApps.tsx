import { useTranslation } from 'react-i18next'
import HeroImage from '@/components/shared/HeroImage'
import PartnersBanner from '@/components/shared/PartnersBanner'
import AppLayout from '@/components/layouts/AppLayout'
import AppCard from '@/components/shared/AppCard'

interface MyApp {
    id: string
    name: string
    logo: string | null
    url: string
}

export default function MyApps({ apps }: { apps: MyApp[] }) {
    const { t } = useTranslation('common')

    return (
        <AppLayout>
            <HeroImage alt={t('welcome.heroTitle')} sizes="(min-width: 700px) 640px, 100vw" className="hero-image-sm mb-4" />

            <div className="section-heading">
                <div>
                    <span className="eyebrow">{t('brand.connectedServices')}</span>
                    <h3>{t('nav.myApps')}</h3>
                </div>
                <span className="text-ava-muted small">{t('brand.appsAvailable', { count: apps.length })}</span>
            </div>

            {apps.length === 0 ? (
                <div className="panel text-center py-5">
                    <i className="bi bi-grid text-ava-muted icon-fs-48" />
                    <p className="text-ava-muted mt-3 mb-0">{t('welcome.noApps')}</p>
                </div>
            ) : (
                <div className="row g-3">
                    {apps.map((app) => (
                        <div key={app.id} className="col-sm-6 col-xl-4">
                            <AppCard app={app} />
                        </div>
                    ))}
                </div>
            )}

            <PartnersBanner sizes="(min-width: 700px) 640px, 100vw" className="mt-5" />
        </AppLayout>
    )
}
