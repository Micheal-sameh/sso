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

/** A launcher: the Avarewase Account picture on top, the apps the user can open, and the partners banner underneath. */
export default function MyApps({ apps }: { apps: MyApp[] }) {
    const { t } = useTranslation('common')
    const [query, setQuery] = useState('')
    const needle = query.trim().toLowerCase()
    const shown = needle ? apps.filter((app) => `${app.name} ${app.url}`.toLowerCase().includes(needle)) : apps

    return (
        <AppLayout>
            <HeroImage alt={t('welcome.heroTitle')} sizes="(min-width: 992px) 1100px, 100vw" className="launcher-top-hero" />

            {apps.length >= 6 && (
                <div className="search-field launcher-search">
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
                    <i className="bi bi-grid text-ava-muted icon-fs-48" aria-hidden="true" />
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
                        <div key={app.id} className="col-md-6 col-xxl-4">
                            <AppCard app={app} />
                        </div>
                    ))}
                </div>
            )}

            <PartnersBanner sizes="(min-width: 992px) 640px, 100vw" className="launcher-family-partners mt-4" />
        </AppLayout>
    )
}
