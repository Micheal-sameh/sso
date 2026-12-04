import { useEffect, useEffectEvent } from 'react'

/** Closes the mobile drawer when the URL changes and, while it is open, on Escape. */
export function useDrawerDismiss(url: string, open: boolean, onClose: () => void) {
    // Reads the latest onClose without re-running on its identity.
    const closeAfterNavigation = useEffectEvent(onClose)
    useEffect(() => {
        closeAfterNavigation()
    }, [url])

    useEffect(() => {
        if (!open) return
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose()
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [open, onClose])
}
