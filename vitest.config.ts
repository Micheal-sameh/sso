import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// Kept apart from vite.config.ts: the Laravel plugin there expects a running
// app (manifest, hot file) and is not needed to render components in jsdom.
export default defineConfig({
    plugins: [react()],
    resolve: { alias: { '@': resolve('resources/ts') } },
    test: {
        environment: 'jsdom',
        setupFiles: ['./resources/ts/test/setup.ts'],
        include: ['resources/ts/**/*.test.{ts,tsx}'],
        clearMocks: true,
        restoreMocks: true,
    },
})
