import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { formPost, pageProps } from '@/test/inertia'
import Login from './Login'

vi.mock('@inertiajs/react', async () => (await import('@/test/inertia')).inertiaMock)

// The real widget loads Cloudflare's script; this one hands out a token on click.
vi.mock('@/shared/ui/Turnstile', async () => {
    const { forwardRef } = await import('react')

    return {
        default: forwardRef<unknown, { onVerify: (token: string) => void }>(function FakeTurnstile({ onVerify }, _ref) {
            return (
                <button type="button" onClick={() => onVerify('turnstile-token')}>
                    Verify human
                </button>
            )
        }),
    }
})

function renderLogin(props: Parameters<typeof Login>[0] = {}, shared: Record<string, unknown> = {}) {
    pageProps.current = { locale: 'en', flash: null, turnstile_site_key: null, errors: {}, ...shared }

    return render(<Login {...props} />)
}

describe('Login page', () => {
    afterEach(() => {
        pageProps.current = {}
    })

    it('posts the entered credentials to /login', async () => {
        const user = userEvent.setup()
        renderLogin()

        await user.type(screen.getByLabelText('Membership Code'), 'M-1001')
        await user.type(screen.getByLabelText('Password'), 'correct horse')
        await user.click(screen.getByLabelText('Remember me'))
        await user.click(screen.getByRole('button', { name: 'Sign In' }))

        expect(formPost).toHaveBeenCalledWith(
            '/login',
            { membership_code: 'M-1001', password: 'correct horse', remember: true, 'cf-turnstile-response': '', hp_extra: '' },
            expect.objectContaining({ onFinish: expect.any(Function) }),
        )
    })

    it('toggles password visibility', async () => {
        const user = userEvent.setup()
        renderLogin()
        const password = screen.getByLabelText('Password')

        expect(password).toHaveAttribute('type', 'password')
        await user.click(screen.getByRole('button', { name: 'Toggle password visibility' }))
        expect(password).toHaveAttribute('type', 'text')
    })

    it('shows server-side validation errors', () => {
        renderLogin({}, { errors: { membership_code: 'These credentials do not match our records.' } })

        expect(screen.getByText('These credentials do not match our records.')).toBeInTheDocument()
    })

    it('names the requesting app during an OAuth sign-in', () => {
        renderLogin({ client: { name: 'Choir Portal', logo: null } })

        expect(screen.getByText('Choir Portal')).toBeInTheDocument()
        expect(screen.getByText(/uses Ava Rewase to sign you in/)).toBeInTheDocument()
    })

    it('keeps Sign In disabled until Turnstile passes, when it is enabled', async () => {
        const user = userEvent.setup()
        renderLogin({}, { turnstile_site_key: 'site-key' })
        const signIn = screen.getByRole('button', { name: 'Sign In' })

        expect(signIn).toBeDisabled()
        await user.click(screen.getByRole('button', { name: 'Verify human' }))
        expect(signIn).toBeEnabled()
    })
})
