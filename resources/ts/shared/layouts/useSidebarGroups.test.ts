import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { useSidebarGroups } from './useSidebarGroups'

const KEY = 'admin-sidebar-collapsed-groups'

describe('useSidebarGroups', () => {
    beforeEach(() => {
        localStorage.clear()
    })

    it('starts with every group expanded when nothing is stored', () => {
        const { result } = renderHook(() => useSidebarGroups())

        expect(result.current.isCollapsed('users')).toBe(false)
    })

    it('toggles a group and remembers it for the next mount', () => {
        const { result, unmount } = renderHook(() => useSidebarGroups())

        act(() => result.current.toggleGroup('users'))
        expect(result.current.isCollapsed('users')).toBe(true)
        unmount()

        const { result: remounted } = renderHook(() => useSidebarGroups())
        expect(remounted.current.isCollapsed('users')).toBe(true)
        expect(remounted.current.isCollapsed('clients')).toBe(false)
    })

    it('falls back to all expanded when the stored value is not valid JSON', () => {
        localStorage.setItem(KEY, '{not json')

        const { result } = renderHook(() => useSidebarGroups())

        expect(result.current.isCollapsed('users')).toBe(false)
    })
})
