import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { ConfirmProvider, useConfirm } from './ConfirmDialog'

function DeleteButton() {
    const confirm = useConfirm()
    const [result, setResult] = useState<string>('pending')

    return (
        <>
            <button type="button" onClick={async () => setResult(String(await confirm('Delete this user?', { confirmLabel: 'Delete' })))}>
                Remove
            </button>
            <output>{result}</output>
        </>
    )
}

function renderWithProvider() {
    return render(
        <ConfirmProvider>
            <DeleteButton />
        </ConfirmProvider>,
    )
}

describe('ConfirmDialog', () => {
    it('resolves true when confirmed and closes', async () => {
        const user = userEvent.setup()
        renderWithProvider()

        await user.click(screen.getByRole('button', { name: 'Remove' }))
        expect(screen.getByText('Delete this user?')).toBeInTheDocument()

        await user.click(screen.getByRole('button', { name: 'Delete' }))

        expect(screen.getByRole('status')).toHaveTextContent('true')
        expect(screen.queryByText('Delete this user?')).not.toBeInTheDocument()
    })

    it('resolves false when cancelled, using the default cancel label', async () => {
        const user = userEvent.setup()
        renderWithProvider()

        await user.click(screen.getByRole('button', { name: 'Remove' }))
        await user.click(screen.getByRole('button', { name: 'Cancel' }))

        expect(screen.getByRole('status')).toHaveTextContent('false')
    })

    it('throws a clear error outside the provider', () => {
        expect(() => render(<DeleteButton />)).toThrow('useConfirm must be used within a ConfirmProvider')
    })
})
