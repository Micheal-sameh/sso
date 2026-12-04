import { useEffect, useState } from 'react'
import { usePage } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import type { SharedProps } from '@/types'

const VARIANT_MAP: Record<string, string> = {
    success: 'success',
    error: 'danger',
    warning: 'warning',
    info: 'info',
}

const ICON_MAP: Record<string, string> = {
    success: 'bi-check-lg',
    danger: 'bi-exclamation-octagon',
    warning: 'bi-exclamation-triangle',
    info: 'bi-info-circle',
}

export default function FlashMessage() {
    const { t } = useTranslation('common')
    const { flash } = usePage<SharedProps>().props
    // The flash that was hidden (timed out or dismissed). Each Inertia visit brings a new
    // flash object, so a new message shows again without resetting any state.
    const [hidden, setHidden] = useState<typeof flash | null>(null)

    useEffect(() => {
        const timer = setTimeout(() => setHidden(flash), 4000)

        return () => clearTimeout(timer)
    }, [flash])

    if (!flash?.message || hidden === flash) {
        return null
    }

    const variant = VARIANT_MAP[flash?.type ?? 'info'] ?? 'info'

    return (
        <div className="toast-popup-wrapper">
            <div className={`alert alert-${variant} alert-dismissible fade show toast-popup shadow`} role="alert">
                <span className={`toast-icon toast-icon-${variant}`}>
                    <i className={`bi ${ICON_MAP[variant] ?? 'bi-info-circle'}`} />
                </span>
                <span>{flash.message}</span>
                <button type="button" className="btn-close" aria-label={t('actions.close')} onClick={() => setHidden(flash)} />
            </div>
        </div>
    )
}
