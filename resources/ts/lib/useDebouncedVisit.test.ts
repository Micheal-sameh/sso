import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { router } from '@/test/inertia'
import { useDebouncedVisit } from './useDebouncedVisit'

vi.mock('@inertiajs/react', async () => (await import('@/test/inertia')).inertiaMock)

describe('useDebouncedVisit', () => {
    beforeEach(() => {
        vi.useFakeTimers()
    })

    afterEach(() => {
        vi.useRealTimers()
    })

    it('visits once, 300 ms after the params stop changing', () => {
        const { rerender } = renderHook(({ search }) => useDebouncedVisit('/admin/users', { search }), {
            initialProps: { search: 'a' },
        })

        vi.advanceTimersByTime(200)
        rerender({ search: 'ab' })
        vi.advanceTimersByTime(299)
        expect(router.get).not.toHaveBeenCalled()

        vi.advanceTimersByTime(1)
        expect(router.get).toHaveBeenCalledTimes(1)
        expect(router.get).toHaveBeenCalledWith('/admin/users', { search: 'ab' }, { preserveState: true, replace: true })
    })

    it('does not restart the timer when re-rendered with equal params', () => {
        const { rerender } = renderHook(({ params }) => useDebouncedVisit('/admin/users', params), {
            initialProps: { params: { search: 'x' } },
        })

        vi.advanceTimersByTime(200)
        rerender({ params: { search: 'x' } })
        vi.advanceTimersByTime(100)

        expect(router.get).toHaveBeenCalledTimes(1)
    })
})
