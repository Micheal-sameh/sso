import { defineConfig, devices } from '@playwright/test'

/**
 * Smoke tests against a running app (Laravel + built or dev assets + database).
 * Nothing is started here: point E2E_BASE_URL at the app, e.g.
 *
 *   E2E_BASE_URL=http://localhost:5000 npm run test:e2e
 *
 * The signed-in test also needs E2E_MEMBERSHIP_CODE and E2E_PASSWORD for an
 * existing active account; without them it is skipped.
 */
export default defineConfig({
    testDir: './e2e',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 1 : 0,
    reporter: process.env.CI ? 'github' : 'list',
    use: {
        baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:5000',
        locale: 'en-US',
        trace: 'retain-on-failure',
    },
    projects: [
        { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
        { name: 'mobile', use: { ...devices['Pixel 7'] } },
    ],
})
