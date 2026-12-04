interface EmptyCardProps {
    /** Large muted icon above the message; omitted when not given. */
    icon?: string
    message: string
    /** Adds side padding to the message. */
    padded?: boolean
}

/** A card holding only a centred "nothing here" message. */
export default function EmptyCard({ icon, message, padded = true }: EmptyCardProps) {
    const messageClass = ['text-ava-muted', icon ? 'mt-3' : null, 'mb-0', padded ? 'px-3' : null].filter(Boolean).join(' ')

    return (
        <div className="ava-card">
            <div className="text-center py-5">
                {icon && <i className={`bi ${icon} text-ava-muted icon-fs-48`} />}
                <p className={messageClass}>{message}</p>
            </div>
        </div>
    )
}
