import { expect, type Page } from '@playwright/test'

export const credentials = {
    membershipCode: process.env.E2E_MEMBERSHIP_CODE ?? '',
    password: process.env.E2E_PASSWORD ?? '',
}

/**
 * Fills and submits the login form. When Turnstile is enabled the button stays
 * disabled until the widget passes, so this waits for it (Cloudflare's test
 * site keys pass on their own).
 */
export async function signIn(page: Page, membershipCode: string, password: string) {
    await page.goto('/login')
    await page.getByLabel('Membership Code').fill(membershipCode)
    await page.getByLabel('Password', { exact: true }).fill(password)

    const submit = page.getByRole('button', { name: /^Sign In(?! with)/ })
    await expect(submit).toBeEnabled({ timeout: 15_000 })
    await submit.click()
}
