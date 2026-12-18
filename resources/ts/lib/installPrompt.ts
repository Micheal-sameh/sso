import { useSyncExternalStore } from 'react'

/** Chrome/Edge/Android's install prompt event (not in lib.dom). */
interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferred: BeforeInstallPromptEvent | null = null
let installed = false
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((listener) => listener())

/**
 * Starts listening for the browser's install prompt. Call once, early: the
 * event fires only once per page load, usually before any component mounts.
 */
export function initInstallPrompt() {
    window.addEventListener('beforeinstallprompt', (event) => {
        event.preventDefault()
        deferred = event as BeforeInstallPromptEvent
        notify()
    })
    window.addEventListener('appinstalled', () => {
        deferred = null
        installed = true
        notify()
    })
}

function isStandalone(): boolean {
    return window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
}

function isIos(): boolean {
    // iPadOS reports itself as a Mac with a touch screen.
    return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
}

/**
 * Whether to offer "Install app", and how: a native one-tap prompt where the
 * browser provides it, otherwise manual steps (Safari's Add to Home Screen).
 */
export function useInstallPrompt() {
    const canPromptNatively = useSyncExternalStore(subscribe, () => deferred !== null, () => false)
    const alreadyInstalled = installed || (typeof window !== 'undefined' && isStandalone())

    const install = async (): Promise<boolean> => {
        if (!deferred) return false
        const event = deferred
        deferred = null
        notify()
        await event.prompt()

        return (await event.userChoice).outcome === 'accepted'
    }

    return {
        /** Hidden once the app is installed and running in its own window. */
        available: !alreadyInstalled,
        canPromptNatively,
        isIos: typeof window !== 'undefined' && isIos(),
        install,
    }
}
