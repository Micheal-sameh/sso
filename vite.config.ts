import { defineConfig } from 'vite'
import laravel from 'laravel-vite-plugin'
import react from '@vitejs/plugin-react'

export default defineConfig({
    plugins: [
        laravel({
            input: [
                'resources/ts/app.tsx',
                // Linked from <head> in app.blade.php (by text direction) so the
                // stylesheet loads with the HTML instead of after app.js runs.
                'resources/ts/styles/bootstrap-ltr.css',
                'resources/ts/styles/bootstrap-rtl.css',
                // Translation chunks, preloaded per page by app.blade.php.
                'resources/ts/i18n/locales/en/index.ts',
                'resources/ts/i18n/locales/ar/index.ts',
                'resources/ts/i18n/locales/en/admin.json',
                'resources/ts/i18n/locales/ar/admin.json',
            ],
            refresh: true,
        }),
        react(),
    ],
    resolve: { alias: { '@': '/resources/ts' } },
    build: {
        rollupOptions: {
            output: {
                // Third-party JS changes far less often than app code; keeping it
                // in its own chunk means a deploy doesn't invalidate it in browser
                // and service-worker caches. JS only: CSS from node_modules (e.g.
                // the per-direction Bootstrap entries) must stay separate.
                manualChunks(id) {
                    if (id.includes('node_modules') && /\.[cm]?[jt]sx?$/.test(id)) {
                        return 'vendor'
                    }
                },
            },
        },
    },
})
