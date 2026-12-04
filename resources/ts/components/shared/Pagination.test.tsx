import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { router } from '@/test/inertia'
import Pagination from './Pagination'

vi.mock('@inertiajs/react', async () => (await import('@/test/inertia')).inertiaMock)

function paginator(currentPage: number, lastPage: number) {
    const pageUrl = (page: number) => `http://localhost/admin/users?search=ann&page=${page}`

    return {
        current_page: currentPage,
        last_page: lastPage,
        links: [
            { url: currentPage > 1 ? pageUrl(currentPage - 1) : null, label: '&laquo; Previous', active: false },
            ...Array.from({ length: lastPage }, (_, i) => ({ url: pageUrl(i + 1), label: String(i + 1), active: i + 1 === currentPage })),
            { url: currentPage < lastPage ? pageUrl(currentPage + 1) : null, label: 'Next &raquo;', active: false },
        ],
    }
}

// Both the mobile and the desktop list are rendered; CSS picks one.
const desktop = () => screen.getAllByRole('navigation')[1]
const mobile = () => screen.getAllByRole('navigation')[0]

describe('Pagination', () => {
    it('renders nothing for a single page', () => {
        const { container } = render(<Pagination pagination={paginator(1, 1)} />)

        expect(container).toBeEmptyDOMElement()
    })

    it('decodes Laravel entity labels to plain text', () => {
        render(<Pagination pagination={paginator(2, 3)} />)

        expect(within(desktop()).getByRole('button', { name: '« Previous' })).toBeInTheDocument()
        expect(within(desktop()).getByRole('button', { name: 'Next »' })).toBeInTheDocument()
    })

    it('disables Previous on the first page', () => {
        render(<Pagination pagination={paginator(1, 3)} />)

        expect(within(desktop()).getByRole('button', { name: '« Previous' })).toBeDisabled()
    })

    it('visits the page URL, keeping the other query params', async () => {
        const user = userEvent.setup()
        render(<Pagination pagination={paginator(1, 3)} />)

        await user.click(within(desktop()).getByRole('button', { name: '3' }))

        expect(router.visit).toHaveBeenCalledWith('http://localhost/admin/users?search=ann&page=3', {
            preserveState: true,
            preserveScroll: true,
        })
    })

    it('condenses long ranges on mobile to the first block, a gap and the current window', () => {
        render(<Pagination pagination={paginator(20, 40)} />)

        const pages = within(mobile())
            .getAllByRole('listitem')
            .slice(1, -1)
            .map((item) => item.textContent)

        expect(pages).toEqual(['1', '2', '3', '4', '…', '17', '18', '19', '20', '21', '22', '23'])
    })

    it('builds mobile page URLs from the paginator links', async () => {
        const user = userEvent.setup()
        render(<Pagination pagination={paginator(20, 40)} />)

        await user.click(within(mobile()).getByRole('button', { name: '22' }))

        expect(router.visit).toHaveBeenCalledWith('http://localhost/admin/users?search=ann&page=22', expect.anything())
    })
})
