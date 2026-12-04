interface FeatureCardProps {
    /** Bootstrap icon class, e.g. `bi-shield-lock`. */
    icon: string
    title: string
    description: string
    className?: string
}

/** An icon tile with a short title and description, used on the public pages. */
export default function FeatureCard({ icon, title, description, className = '' }: FeatureCardProps) {
    return (
        <div className={`feature-card ${className}`.trim()}>
            <div className="icon-tile text-ava-secondary mb-3">
                <i className={`bi ${icon}`} />
            </div>
            <h5 className="mb-2">{title}</h5>
            <p className="text-ava-muted small mb-0">{description}</p>
        </div>
    )
}
