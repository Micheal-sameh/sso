import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import PasskeyLoginButton from './PasskeyLoginButton'

const hook = vi.hoisted(() => ({
    verify: vi.fn(),
    state: { isLoading: false, error: null as string | null, isSupported: true },
    options: undefined as { remember: () => boolean; onSuccess: (r: { redirect?: string }) => void } | undefined,
}))

vi.mock('@laravel/passkeys/react', () => ({
    usePasskeyVerify: (options: typeof hook.options) => {
        hook.options = options

        return { verify: hook.verify, ...hook.state }
    },
}))

describe('PasskeyLoginButton', () => {
    beforeEach(() => {
        hook.verify.mockReset()
        hook.state = { isLoading: false, error: null, isSupported: true }
    })

    it('starts the passkey ceremony when clicked', async () => {
        render(<PasskeyLoginButton remember={() => false} />)

        await userEvent.setup().click(screen.getByRole('button', { name: 'Sign in with a passkey' }))

        expect(hook.verify).toHaveBeenCalledOnce()
    })

    it('renders nothing where the browser has no passkey support', () => {
        hook.state.isSupported = false

        const { container } = render(<PasskeyLoginButton remember={() => false} />)

        expect(container).toBeEmptyDOMElement()
    })

    it('asks for the "remember me" choice at the moment it is used', () => {
        let remember = false
        render(<PasskeyLoginButton remember={() => remember} />)

        remember = true

        expect(hook.options?.remember()).toBe(true)
    })

    it('does not show an error for a background autofill failure the user never triggered', () => {
        hook.state.error = 'SecurityError'

        render(<PasskeyLoginButton remember={() => false} />)

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('shows a friendly message when the button the user pressed fails', async () => {
        hook.state.error = 'NotAllowedError'

        render(<PasskeyLoginButton remember={() => false} />)
        await userEvent.setup().click(screen.getByRole('button', { name: 'Sign in with a passkey' }))

        expect(screen.getByRole('alert')).toHaveTextContent('We could not sign you in with a passkey')
    })
})
