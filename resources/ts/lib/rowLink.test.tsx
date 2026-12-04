import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { forwardRowClick, rowIgnore, rowLink, rowLinkHost } from './rowLink'

function Row({ onOpen, onAction }: { onOpen: () => void; onAction: () => void }) {
    return (
        <div {...rowLinkHost}>
            <span>Ann Smith</span>
            <button type="button" onClick={onOpen} {...rowLink}>
                Open
            </button>
            <div {...rowIgnore}>
                <span>Actions</span>
                <button type="button" onClick={onAction}>
                    Delete
                </button>
            </div>
        </div>
    )
}

describe('row links', () => {
    beforeEach(() => document.addEventListener('click', forwardRowClick))
    afterEach(() => document.removeEventListener('click', forwardRowClick))

    it('opens the row when its plain content is clicked', async () => {
        const onOpen = vi.fn()
        render(<Row onOpen={onOpen} onAction={vi.fn()} />)

        await userEvent.click(screen.getByText('Ann Smith'))

        expect(onOpen).toHaveBeenCalledTimes(1)
    })

    it('runs another control without opening the row', async () => {
        const onOpen = vi.fn()
        const onAction = vi.fn()
        render(<Row onOpen={onOpen} onAction={onAction} />)

        await userEvent.click(screen.getByRole('button', { name: 'Delete' }))

        expect(onAction).toHaveBeenCalledTimes(1)
        expect(onOpen).not.toHaveBeenCalled()
    })

    it('ignores clicks inside an ignored area', async () => {
        const onOpen = vi.fn()
        render(<Row onOpen={onOpen} onAction={vi.fn()} />)

        await userEvent.click(screen.getByText('Actions'))

        expect(onOpen).not.toHaveBeenCalled()
    })

    it('opens once when the primary control itself is clicked', async () => {
        const onOpen = vi.fn()
        render(<Row onOpen={onOpen} onAction={vi.fn()} />)

        await userEvent.click(screen.getByRole('button', { name: 'Open' }))

        expect(onOpen).toHaveBeenCalledTimes(1)
    })
})
