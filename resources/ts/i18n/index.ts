import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

export const defaultNS = 'common'

export type Locale = 'en' | 'ar'

type Strings = Record<string, unknown>

// Translations are code-split instead of bundled into app.js: one chunk per
// language (every namespace but `admin`), plus `admin` on its own since it is
// about half of all strings and only admin pages use it. app.blade.php
// preloads the chunks the current page needs, so this adds no round trip.
// Switching language does a full reload, so only one language is ever needed.
const localeBundles = import.meta.glob<{ default: Record<string, Strings> }>('./locales/*/index.ts')
const adminBundles = import.meta.glob<{ default: Strings }>('./locales/*/admin.json')

/** The page language as rendered by the server (<html lang>). */
export function documentLocale(): Locale {
    return document.documentElement.lang === 'ar' ? 'ar' : 'en'
}

i18n.use(initReactI18next).init({
    lng: documentLocale(),
    // Arabic has every key English has, so no English fallback is loaded.
    fallbackLng: false,
    defaultNS,
    ns: ['common', 'auth', 'account', 'admin', 'oauth', 'errors'],
    resources: {},
    interpolation: {
        escapeValue: false,
    },
})

export async function loadLocale(locale: Locale): Promise<void> {
    if (!i18n.hasResourceBundle(locale, defaultNS)) {
        const { default: namespaces } = await localeBundles[`./locales/${locale}/index.ts`]()
        for (const [ns, strings] of Object.entries(namespaces)) {
            i18n.addResourceBundle(locale, ns, strings, true, true)
        }
    }
    if (i18n.language !== locale) {
        await i18n.changeLanguage(locale)
    }
}

export async function loadAdminNamespace(locale: Locale): Promise<void> {
    if (i18n.hasResourceBundle(locale, 'admin')) return
    const { default: strings } = await adminBundles[`./locales/${locale}/admin.json`]()
    i18n.addResourceBundle(locale, 'admin', strings, true, true)
}

export default i18n
