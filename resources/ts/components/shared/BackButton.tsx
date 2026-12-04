import { router } from '@inertiajs/react'

interface BackButtonProps {
    href: string
    label: string
}

/** Small outlined "← back to …" button used in page headers. */
export default function BackButton({ href, label }: BackButtonProps) {
    return (
        <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => router.visit(href)}>
            <i className="bi bi-arrow-left me-1" />
            {label}
        </button>
    )
}
