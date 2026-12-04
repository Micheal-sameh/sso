import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { pageProps } from '@/test/inertia'
import FlashMessage from './FlashMessage'

vi.mock('@inertiajs/react', async () => (await import('@/test/inertia')).inertiaMock)

describe('FlashMessage', () => {
    afterEach(() => {
        vi.useRealTimers()
        pageProps.current = {}
    })

    it('renders nothing without a flash message', () => {
        pageProps.current = { flash: null }
        const { container } = render(<FlashMessage />)

        expect(container).toBeEmptyDOMElement()
    })

    it('maps an error flash to a danger alert', () => {
        pageProps.current = { flash: { type: 'error', message: 'Invalid credentials' } }
        render(<FlashMessage />)

        const alert = screen.getByRole('alert')
        expect(alert).toHaveTextContent('Invalid credentials')
        expect(alert).toHaveClass('alert-danger')
    })

    it('hides itself after four seconds', () => {
        vi.useFakeTimers()
        pageProps.current = { flash: { type: 'success', message: 'Saved' } }
        render(<FlashMessage />)

        act(() => vi.advanceTimersByTime(3999))
        expect(screen.getByRole('alert')).toBeInTheDocument()

        act(() => vi.advanceTimersByTime(1))
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('can be dismissed', async () => {
        const user = userEvent.setup()
        pageProps.current = { flash: { type: 'info', message: 'Heads up' } }
        render(<FlashMessage />)

        await user.click(screen.getByRole('button', { name: 'Close' }))

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
})
