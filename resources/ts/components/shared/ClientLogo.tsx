interface ClientLogoProps {
    client: { app_name: string; app_logo_url: string | null; is_internal: boolean }
    size: number
}

/** A client's logo, falling back to an internal/external icon when it has none or it fails to load. */
export default function ClientLogo({ client, size }: ClientLogoProps) {
    return (
        <>
            {client.app_logo_url && (
                <img
                    src={client.app_logo_url}
                    alt={client.app_name}
                    width={size}
                    height={size}
                    className="rounded"
                    onError={(e) => {
                        e.currentTarget.style.display = 'none'
                        e.currentTarget.nextElementSibling?.classList.remove('d-none')
                    }}
                />
            )}
            <div
                className={`icon-tile ${client.is_internal ? 'text-ava-secondary' : 'text-ava-muted'} ${client.app_logo_url ? 'd-none' : ''}`}
            >
                <i className={`bi ${client.is_internal ? 'bi-building' : 'bi-cloud'}`} />
            </div>
        </>
    )
}
