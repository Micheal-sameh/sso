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
            ],
            refresh: true,
        }),
        react(),
    ],
    resolve: { alias: { '@': '/resources/ts' } },
})
