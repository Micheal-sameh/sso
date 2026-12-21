import { useTranslation } from 'react-i18next'

interface AppCardProps {
    app: { id: string; name: string; logo: string | null; url: string }
}

/** Launcher tile for an app the signed-in user can open. */
export default function AppCard({ app }: AppCardProps) {
    const { t } = useTranslation('common')
    // Only http(s): a stored javascript:/data: URL must never become a link.
    const safeUrl = app.url && /^https?:\/\//i.test(app.url) ? app.url : null

    const host = safeUrl ? new URL(safeUrl).host : null

    return (
        <article className={`app-card${safeUrl ? ' is-link' : ''}`}>
            {app.logo ? (
                <img src={app.logo} alt="" width={56} height={56} className="app-card-logo" />
            ) : (
                <div className="app-card-logo app-card-logo-fallback" aria-hidden="true">{app.name.slice(0, 2).toUpperCase()}</div>
            )}
            <div className="min-w-0">
                <h3 className="app-card-title text-truncate">
                    {safeUrl ? (
                        <a href={safeUrl} className="stretched-link app-card-link" aria-label={`${t('welcome.openApp')} ${app.name}`}>
                            {app.name}
                        </a>
                    ) : (
                        app.name
                    )}
                </h3>
                <p className="app-card-subtitle text-truncate mb-0" dir="ltr">{host ?? t('brand.appSubtitle')}</p>
            </div>
            {safeUrl && <i className="bi bi-arrow-up-right app-card-go" aria-hidden="true" />}
        </article>
    )
}
