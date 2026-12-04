import { expect, test } from '@playwright/test'
import { credentials, signIn } from './helpers'

test.describe('public pages', () => {
    test('welcome page renders without errors', async ({ page }) => {
        const errors: string[] = []
        page.on('pageerror', (error) => errors.push(error.message))

        await page.goto('/')

        await expect(page.locator('#app-splash')).toHaveCount(0)
        await expect(page.locator('body')).not.toBeEmpty()
        expect(errors).toEqual([])
    })

    test('guests are sent to the login page', async ({ page }) => {
        await page.goto('/account')

        await expect(page).toHaveURL(/\/login$/)
        await expect(page.getByRole('heading', { name: 'Sign in to your account' })).toBeVisible()
    })
})

test.describe('login', () => {
    test('shows the form with a link to password reset', async ({ page }) => {
        await page.goto('/login')

        await expect(page.getByLabel('Membership Code')).toBeFocused()
        await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'password')

        await page.getByRole('link', { name: 'Forgot password?' }).click()
        await expect(page).toHaveURL(/\/forgot-password$/)
    })

    test('rejects unknown credentials and stays on the page', async ({ page }) => {
        // A code no account uses, so no real account collects a failed attempt.
        await signIn(page, `e2e-nobody-${Date.now()}`, 'not-the-password')

        await expect(page).toHaveURL(/\/login$/)
        await expect(page.getByRole('alert')).toContainText('Invalid credentials')
    })

    test('signs in with valid credentials', async ({ page }) => {
        test.skip(!credentials.membershipCode || !credentials.password, 'Set E2E_MEMBERSHIP_CODE and E2E_PASSWORD')

        await signIn(page, credentials.membershipCode, credentials.password)

        // Accounts with MFA stop at the second-factor page; others land in the app.
        await expect(page).not.toHaveURL(/\/login$/)
        await expect(page.getByRole('heading', { name: 'Sign in to your account' })).toHaveCount(0)
    })
})
