import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { router } from '@/test/inertia'
import { ConfirmProvider } from '@/shared/ui/ConfirmDialog'
import type { PasskeySummary } from '@/types'
import PasskeysCard from './PasskeysCard'

vi.mock('@inertiajs/react', async () => (await import('@/test/inertia')).inertiaMock)

const fetchMock = vi.fn()

const hook = vi.hoisted(() => ({
    register: vi.fn(),
    state: { isLoading: false, error: null as string | null, isSupported: true },
}))

vi.mock('@laravel/passkeys/react', () => ({
    usePasskeyRegister: () => ({ register: hook.register, ...hook.state }),
}))

const passkeys: PasskeySummary[] = [
    { id: 1, name: 'My iPhone', last_used_at: '2026-12-10T10:00:00Z', created_at: '2026-12-01T10:00:00Z' },
    { id: 2, name: 'Work laptop', last_used_at: null, created_at: '2026-12-02T10:00:00Z' },
]

function renderCard(list = passkeys) {
    return render(
        <ConfirmProvider>
            <PasskeysCard passkeys={list} />
        </ConfirmProvider>,
    )
}

describe('PasskeysCard', () => {
    beforeEach(() => {
        hook.register.mockReset()
        router.delete.mockReset()
        router.reload.mockReset()
        fetchMock.mockReset()
        fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({}) })
        vi.stubGlobal('fetch', fetchMock)
        hook.state = { isLoading: false, error: null, isSupported: true }
    })

    it('lists the passkeys with when they were last used', () => {
        renderCard()

        expect(screen.getByText('My iPhone')).toBeInTheDocument()
        expect(screen.getByText('Work laptop')).toBeInTheDocument()
        expect(screen.getByText('Not used yet')).toBeInTheDocument()
    })

    it('registers a new passkey under the name typed', async () => {
        const user = userEvent.setup()
        renderCard([])

        const name = screen.getByLabelText('Device name')
        await user.clear(name)
        await user.type(name, 'Family tablet')
        await user.click(screen.getByRole('button', { name: 'Add passkey' }))

        expect(hook.register).toHaveBeenCalledWith('Family tablet')
    })

    it('removes a passkey only after confirming', async () => {
        const user = userEvent.setup()
        renderCard()

        await user.click(screen.getAllByRole('button', { name: 'Remove' })[0])
        expect(router.delete).not.toHaveBeenCalled()

        // The confirm dialog's own button.
        const buttons = await screen.findAllByRole('button', { name: 'Remove' })
        await user.click(buttons[buttons.length - 1])

        expect(router.delete).toHaveBeenCalledWith('/user/passkeys/1')
    })

    it('renames a passkey', async () => {
        const user = userEvent.setup()
        renderCard()

        await user.click(screen.getAllByRole('button', { name: 'Rename' })[0])
        const input = screen.getByDisplayValue('My iPhone')
        await user.clear(input)
        await user.type(input, 'Mum\'s phone')
        await user.click(screen.getByRole('button', { name: 'Save' }))

        expect(fetchMock).toHaveBeenCalledWith(
            '/account/passkeys/1',
            expect.objectContaining({ method: 'PATCH', body: JSON.stringify({ name: "Mum's phone" }) }),
        )
        await vi.waitFor(() => expect(router.reload).toHaveBeenCalledWith({ only: ['passkeys'] }))
    })

    it('explains when the browser has no passkey support', () => {
        hook.state.isSupported = false

        renderCard()

        expect(screen.getByText('This browser or device does not support passkeys.')).toBeInTheDocument()
        expect(screen.queryByRole('button', { name: 'Add passkey' })).not.toBeInTheDocument()
    })
})
