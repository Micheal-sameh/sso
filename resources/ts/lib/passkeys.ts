const PROMPT_KEY = 'ava-passkey-prompt'
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000

/** A readable default so a list of passkeys isn't full of identical rows. */
export function defaultPasskeyName(): string {
    const ua = navigator.userAgent
    if (/iPhone/.test(ua)) return 'iPhone'
    if (/iPad/.test(ua)) return 'iPad'
    if (/Android/.test(ua)) return 'Android'
    if (/Windows/.test(ua)) return 'Windows'
    if (/Macintosh/.test(ua)) return 'Mac'

    return 'My device'
}

/** True while the user has asked not to be nagged ("Not now" for a week, or "Don't ask again"). */
export function isPasskeyPromptSnoozed(now = Date.now()): boolean {
    try {
        const stored = localStorage.getItem(PROMPT_KEY)
        if (stored === null) return false
        if (stored === 'never') return true

        return now < Number(stored)
    } catch {
        return false
    }
}

export function snoozePasskeyPrompt(forever = false, now = Date.now()): void {
    try {
        localStorage.setItem(PROMPT_KEY, forever ? 'never' : String(now + SNOOZE_MS))
    } catch {
        // Blocked storage: the prompt will simply come back on the next page.
    }
}
