import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { router } from '@/test/inertia'
import { ConfirmProvider } from '@/shared/ui/ConfirmDialog'
import UserPasskeysPanel from './UserPasskeysPanel'

vi.mock('@inertiajs/react', async () => (await import('@/test/inertia')).inertiaMock)

const passkeys = [{ id: 7, name: 'Lost iPhone', last_used_at: null, created_at: '2026-12-01T10:00:00Z' }]

const renderPanel = (list = passkeys) =>
    render(
        <ConfirmProvider>
            <UserPasskeysPanel userId={42} passkeys={list} />
        </ConfirmProvider>,
    )

describe('UserPasskeysPanel', () => {
    beforeEach(() => router.delete.mockReset())

    it('says when the user has no passkeys', async () => {
        await import('@/i18n').then((m) => m.loadAdminNamespace('en'))
        renderPanel([])

        expect(screen.getByText('This user has no passkeys.')).toBeInTheDocument()
    })

    it('removes a passkey for the user once the admin confirms', async () => {
        await import('@/i18n').then((m) => m.loadAdminNamespace('en'))
        const user = userEvent.setup()
        renderPanel()

        await user.click(screen.getByRole('button', { name: 'Remove' }))
        expect(router.delete).not.toHaveBeenCalled()

        const buttons = await screen.findAllByRole('button', { name: 'Remove' })
        await user.click(buttons[buttons.length - 1])

        expect(router.delete).toHaveBeenCalledWith('/admin/users/42/passkeys/7')
    })
})
