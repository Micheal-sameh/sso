import { useState } from 'react'
import { usePage } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import HeroImage from '@/shared/ui/HeroImage'
import PartnersBanner from '@/shared/ui/PartnersBanner'
import AppLayout from '@/shared/layouts/AppLayout'
import AppCard from '@/shared/ui/AppCard'
import type { SharedProps } from '@/types'

interface MyApp {
    id: string
    name: string
    logo: string | null
    url: string
}

/** A launcher: a greeting band with search, the apps the user can open, and the family banners underneath. */
export default function MyApps({ apps }: { apps: MyApp[] }) {
    const { t } = useTranslation('common')
    const user = usePage<SharedProps>().props.auth.user
    const [query, setQuery] = useState('')
    const needle = query.trim().toLowerCase()
    const shown = needle ? apps.filter((app) => `${app.name} ${app.url}`.toLowerCase().includes(needle)) : apps
    const firstName = user?.name.split(' ')[0] ?? ''

    return (
        <AppLayout>
            <section className="launcher-hero" aria-labelledby="launcher-title">
                <div className="min-w-0">
                    <span className="eyebrow">{t('brand.connectedServices')}</span>
                    <h1 id="launcher-title" className="launcher-title">
                        {t('brand.welcomeBack', { name: firstName })}
                    </h1>
                    <p className="launcher-sub">{apps.length > 0 ? t('brand.pickApp') : t('welcome.noApps')}</p>
                </div>

                {apps.length > 0 && (
                    <div className="launcher-tools">
                        {apps.length >= 6 && (
                            <div className="search-field">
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
                        <span className="launcher-count">{t('brand.appsAvailable', { count: apps.length })}</span>
                    </div>
                )}
            </section>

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

            <div className="launcher-family">
                <HeroImage alt={t('welcome.heroTitle')} sizes="(min-width: 992px) 420px, 100vw" className="launcher-family-hero" />
                <PartnersBanner sizes="(min-width: 992px) 640px, 100vw" className="launcher-family-partners" />
            </div>
        </AppLayout>
    )
}
