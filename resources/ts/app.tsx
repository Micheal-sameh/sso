import { createInertiaApp } from '@inertiajs/react'
import { createRoot } from 'react-dom/client'
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers'
import { I18nextProvider } from 'react-i18next'
import { ConfirmProvider } from '@/components/shared/ConfirmDialog'
import i18n from '@/i18n'
import type { SharedProps } from '@/types'
import 'bootstrap-icons/font/bootstrap-icons.css'
// Only the dropdown plugin is used (UserMenu); the full bundle added ~80 KB.
import 'bootstrap/js/dist/dropdown'
import '@/styles/app.css'
import { initTheme } from '@/lib/theme'

initTheme()

const MIN_SPLASH_MS = 120
const splashStartedAt = performance.now()

createInertiaApp({
    title: (title) => (title ? `${title} - Avarewase Auth` : 'Avarewase Auth'),
    resolve: (name) =>
        resolvePageComponent(`./pages/${name}.tsx`, import.meta.glob('./pages/**/*.tsx')),
    setup({ el, App, props }) {
        const { locale } = props.initialPage.props as unknown as SharedProps
        i18n.changeLanguage(locale)

        createRoot(el).render(
            <I18nextProvider i18n={i18n}>
                <ConfirmProvider>
                    <App {...props} />
                </ConfirmProvider>
            </I18nextProvider>,
        )

        // Keep the splash up for at least MIN_SPLASH_MS regardless of how
        // fast the app mounted, so it doesn't just flash on a fast load.
        const elapsed = performance.now() - splashStartedAt
        const remaining = Math.max(MIN_SPLASH_MS - elapsed, 0)

        setTimeout(() => {
            const splash = document.getElementById('app-splash')
            if (!splash) return
            splash.classList.add('app-splash-hide')
            setTimeout(() => splash.remove(), 300)
        }, remaining)
    },
})

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch(() => {
            // Installability/offline support is a progressive enhancement; a
            // failed registration (e.g. unsupported browser policy) shouldn't
            // block the app from working normally.
        })
    })
}
