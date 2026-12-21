import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import HeroImage from '@/shared/ui/HeroImage'
import PartnersBanner from '@/shared/ui/PartnersBanner'
import AppLayout from '@/shared/layouts/AppLayout'
import AppCard from '@/shared/ui/AppCard'

interface MyApp {
    id: string
    name: string
    logo: string | null
    url: string
}

export default function MyApps({ apps }: { apps: MyApp[] }) {
    const { t } = useTranslation('common')
    const [query, setQuery] = useState('')
    const needle = query.trim().toLowerCase()
    const shown = needle ? apps.filter((app) => `${app.name} ${app.url}`.toLowerCase().includes(needle)) : apps

    return (
        <AppLayout>
            <div className="section-heading">
                <div>
                    <span className="eyebrow">{t('brand.connectedServices')}</span>
                    <h3>{t('nav.myApps')}</h3>
                </div>
                <span className="count-pill">{t('brand.appsAvailable', { count: apps.length })}</span>
            </div>

            {apps.length >= 6 && (
                <div className="search-field mb-3">
                    <i className="bi bi-search" aria-hidden="true" />
                    <input
                        type="search"
                        className="form-control"
                        value={query}
                        placeholder={t('brand.searchApps')}
                        aria-label={t('brand.searchApps')}
                        onChange={(event) => setQuery(event.target.value)}
                    />
                </div>
            )}

            {apps.length === 0 ? (
                <div className="panel text-center py-5">
                    <i className="bi bi-grid text-ava-muted icon-fs-48" />
                    <p className="text-ava-muted mt-3 mb-0">{t('welcome.noApps')}</p>
                </div>
            ) : shown.length === 0 ? (
                <div className="panel text-center py-5">
                    <i className="bi bi-search text-ava-muted icon-fs-48" aria-hidden="true" />
                    <p className="text-ava-muted mt-3 mb-0">{t('brand.noAppsMatch')}</p>
                </div>
            ) : (
                <div className="row g-3">
                    {shown.map((app) => (
                        <div key={app.id} className="col-sm-6 col-xl-4">
                            <AppCard app={app} />
                        </div>
                    ))}
                </div>
            )}

            <HeroImage alt={t('welcome.heroTitle')} sizes="(min-width: 700px) 640px, 100vw" className="hero-image-sm mt-5" />

            <PartnersBanner sizes="(min-width: 700px) 640px, 100vw" className="mt-4" />
        </AppLayout>
    )
}
