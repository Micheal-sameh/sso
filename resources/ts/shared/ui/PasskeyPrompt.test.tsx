import { render, screen } from '@testing-library/react'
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
    onSuccess: undefined as (() => void) | undefined,
    state: { isLoading: false, error: null as string | null, isSupported: true },
}))

vi.mock('@laravel/passkeys/react', () => ({
    usePasskeyRegister: (options: { onSuccess: () => void }) => {
        hook.onSuccess = options.onSuccess

        return { register: hook.register, ...hook.state }
    },
}))

describe('PasskeyPrompt', () => {
    beforeEach(() => {
        localStorage.clear()
        hook.register.mockReset()
        router.reload.mockReset()
        hook.state = { isLoading: false, error: null, isSupported: true }
        pageUrl.current = '/account/my-apps'
        pageProps.current = { passkey_prompt: true }
    })

    afterEach(() => {
        pageProps.current = {}
    })

    it('offers to set up a passkey to a signed-in user without one', () => {
        render(<PasskeyPrompt />)

        expect(screen.getByRole('dialog')).toHaveTextContent('Sign in faster next time')
    })

    it('stays hidden for users who already have a passkey', () => {
        pageProps.current = { passkey_prompt: false }

        render(<PasskeyPrompt />)

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('stays hidden where the browser has no passkey support', () => {
        hook.state.isSupported = false

        render(<PasskeyPrompt />)

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('stays hidden on the Security page, which has its own passkey card', () => {
        pageUrl.current = '/account/mfa'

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

        hook.onSuccess?.()
        // The server now reports a passkey, but the confirmation must stay up.
        pageProps.current = { passkey_prompt: false }
        rerender(<PasskeyPrompt />)

        expect(await screen.findByText('Passkey added')).toBeInTheDocument()
        expect(router.reload).toHaveBeenCalledWith({ only: ['passkey_prompt'] })

        await user.click(screen.getByRole('button', { name: 'Done' }))
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('"Not now" hides it and snoozes it for a week', async () => {
        const user = userEvent.setup()
        const { unmount } = render(<PasskeyPrompt />)

        await user.click(screen.getByRole('button', { name: 'Not now' }))
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
        unmount()

        render(<PasskeyPrompt />)
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

        // A week later it comes back.
        localStorage.setItem('ava-passkey-prompt', String(Date.now() - 1000))
        const again = render(<PasskeyPrompt />)
        expect(again.container.ownerDocument.querySelector('[role="dialog"]')).not.toBeNull()
    })

    it('"Don\'t ask again" silences it for good', async () => {
        await userEvent.setup().click((render(<PasskeyPrompt />), screen.getByRole('button', { name: "Don't ask again" })))

        expect(localStorage.getItem('ava-passkey-prompt')).toBe('never')
    })
})
