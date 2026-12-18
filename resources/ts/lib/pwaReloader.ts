const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000

function isEditing(): boolean {
    const el = document.activeElement
    if (!(el instanceof HTMLElement)) return false
    return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)
}

/**
 * Registers the service worker and keeps an installed/long-open PWA current.
 *
 * - Checks for a new /sw.js on load, hourly, and whenever the app comes back to
 *   the foreground (installed PWAs are rarely reloaded, so the browser's own
 *   check can be days late).
 * - sw.js calls skipWaiting()/clients.claim(), so a new worker takes control at
 *   once; the page then reloads so it runs the new code instead of a mix of old
 *   page and new worker. The reload waits while the user is typing in a field
 *   (or until the app is backgrounded) so no input is lost.
 */
export function initPwaReloader() {
    if (!('serviceWorker' in navigator)) return

    // No controller yet means this is the first install: nothing stale to replace.
    const hadController = !!navigator.serviceWorker.controller
    let pending = false
    let reloading = false

    const reloadIfReady = () => {
        if (!pending || reloading) return
        if (document.visibilityState === 'visible' && isEditing()) return
        reloading = true
        window.location.reload()
    }

    navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController) return
        pending = true
        reloadIfReady()
    })

    // Run after focus has actually moved, so activeElement is the new target.
    document.addEventListener('focusout', () => setTimeout(reloadIfReady, 0))

    window.addEventListener('load', () => {
        navigator.serviceWorker
            .register('/sw.js', { updateViaCache: 'none' })
            .then((registration) => {
                const check = () => registration.update().catch(() => undefined)
                setInterval(check, UPDATE_CHECK_INTERVAL_MS)
                document.addEventListener('visibilitychange', () => {
                    if (document.visibilityState === 'visible') check()
                    reloadIfReady()
                })
            })
            .catch(() => {
                // Installability/offline support is a progressive enhancement; a
                // failed registration (e.g. unsupported browser policy) shouldn't
                // block the app from working normally.
            })
    })
}
