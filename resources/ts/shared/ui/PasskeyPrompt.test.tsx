import { ServerError } from '@laravel/passkeys'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { pageProps, router } from '@/test/inertia'
import PasskeyPrompt from './PasskeyPrompt'

const pageUrl = vi.hoisted(() => ({ current: '/account/my-apps' }))

vi.mock('@inertiajs/react', async () => {
    const { inertiaMock, pageProps: props } = await import('@/test/inertia')

    return { ...inertiaMock, usePage: () => ({ props: props.current, url: pageUrl.current }) }
})

const hook = vi.hoisted(() => ({
    register: vi.fn(),
    options: undefined as { onSuccess: () => void; onError: (e: unknown) => void } | undefined,
    state: { isLoading: false, error: null as string | null, isSupported: true },
}))

vi.mock('@laravel/passkeys/react', () => ({
    usePasskeyRegister: (options: NonNullable<typeof hook.options>) => {
        hook.options = options

        return { register: hook.register, ...hook.state }
    },
}))

const fetchMock = vi.fn()

describe('PasskeyPrompt', () => {
    beforeEach(() => {
        hook.register.mockReset()
        router.reload.mockReset()
        fetchMock.mockReset()
        fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({}) })
        vi.stubGlobal('fetch', fetchMock)
        hook.state = { isLoading: false, error: null, isSupported: true }
        pageUrl.current = '/account/my-apps'
        pageProps.current = { passkey_prompt: true, csrf_token: 'csrf' }
    })

    afterEach(() => {
        pageProps.current = {}
        vi.unstubAllGlobals()
    })

    it('offers to set up a passkey to a signed-in user without one', () => {
        render(<PasskeyPrompt />)

        expect(screen.getByRole('dialog')).toHaveTextContent('Sign in faster next time')
    })

    it.each([
        ['already has a passkey (or snoozed it)', { passkey_prompt: false }, '/account/my-apps'],
        ['is on the Security page', { passkey_prompt: true }, '/account/mfa'],
        ['is on the OAuth consent screen', { passkey_prompt: true }, '/oauth/authorize?client_id=1'],
    ])('stays hidden when the user %s', (_label, props, url) => {
        pageProps.current = props
        pageUrl.current = url

        render(<PasskeyPrompt />)

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('stays hidden where the browser has no passkey support', () => {
        hook.state.isSupported = false

        render(<PasskeyPrompt />)

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('registers a passkey named after the device when set up is tapped', async () => {
        render(<PasskeyPrompt />)

        await userEvent.setup().click(screen.getByRole('button', { name: 'Set up passkey' }))

        expect(hook.register).toHaveBeenCalledOnce()
        expect(hook.register.mock.calls[0][0]).toEqual(expect.any(String))
    })

    it('confirms once the passkey is added and refreshes the flag', async () => {
        const user = userEvent.setup()
        const { rerender } = render(<PasskeyPrompt />)

        hook.options?.onSuccess()
        // The server now reports a passkey, but the confirmation must stay up.
        pageProps.current = { passkey_prompt: false }
        rerender(<PasskeyPrompt />)

        expect(await screen.findByText('Passkey added')).toBeInTheDocument()
        expect(router.reload).toHaveBeenCalledWith({ only: ['passkey_prompt'] })

        await user.click(screen.getByRole('button', { name: 'Done' }))
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('"Not now" hides it and tells the server to snooze it for a week', async () => {
        await userEvent.setup().click((render(<PasskeyPrompt />), screen.getByRole('button', { name: 'Not now' })))

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
        expect(fetchMock).toHaveBeenCalledWith(
            '/account/passkeys/prompt/dismiss',
            expect.objectContaining({ method: 'POST', body: JSON.stringify({ forever: false }) }),
        )
    })

    it('"Don\'t ask again" tells the server to stop asking for good', async () => {
        await userEvent.setup().click((render(<PasskeyPrompt />), screen.getByRole('button', { name: "Don't ask again" })))

        expect(fetchMock).toHaveBeenCalledWith(
            '/account/passkeys/prompt/dismiss',
            expect.objectContaining({ body: JSON.stringify({ forever: true }) }),
        )
    })

    describe('when the sign-in is too old to add a passkey', () => {
        const askForPassword = async () => {
            const user = userEvent.setup()
            render(<PasskeyPrompt />)
            await user.click(screen.getByRole('button', { name: 'Set up passkey' }))
            hook.options?.onError(new ServerError('Confirm your password', 423))

            return user
        }

        it('asks for the password instead of failing', async () => {
            await askForPassword()

            expect(await screen.findByLabelText('Password')).toBeInTheDocument()
            expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        })

        it('registers the passkey after the password is confirmed', async () => {
            const user = await askForPassword()

            await user.type(await screen.findByLabelText('Password'), 'correct horse')
            await user.click(screen.getByRole('button', { name: 'Confirm and continue' }))

            await waitFor(() => expect(hook.register).toHaveBeenCalledTimes(2))
            expect(fetchMock).toHaveBeenCalledWith(
                '/account/passkeys/confirm-password',
                expect.objectContaining({ body: JSON.stringify({ password: 'correct horse' }) }),
            )
        })

        it('says so, and does not register, when the password is wrong', async () => {
            fetchMock.mockResolvedValue({ ok: false, status: 422, json: async () => ({}) })
            const user = await askForPassword()

            await user.type(await screen.findByLabelText('Password'), 'nope')
            await user.click(screen.getByRole('button', { name: 'Confirm and continue' }))

            expect(await screen.findByText('That password is not correct.')).toBeInTheDocument()
            expect(hook.register).toHaveBeenCalledTimes(1)
        })
    })
})
