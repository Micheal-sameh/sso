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
