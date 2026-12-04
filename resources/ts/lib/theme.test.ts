import { beforeEach, describe, expect, it, vi } from 'vitest'
import { applyTheme, currentTheme, initTheme } from './theme'

function mockPrefersDark(prefersDark: boolean) {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: prefersDark && query.includes('dark') }))
}

describe('theme', () => {
    beforeEach(() => {
        localStorage.clear()
        delete document.documentElement.dataset.theme
        delete document.documentElement.dataset.bsTheme
        vi.unstubAllGlobals()
    })

    it('applies the theme to the document and remembers it', () => {
        applyTheme('dark')

        expect(document.documentElement.dataset.theme).toBe('dark')
        expect(document.documentElement.dataset.bsTheme).toBe('dark')
        expect(currentTheme()).toBe('dark')
        expect(localStorage.getItem('ava-theme')).toBe('dark')
    })

    it('prefers a stored choice over the system setting', () => {
        localStorage.setItem('ava-theme', 'light')
        mockPrefersDark(true)

        initTheme()

        expect(currentTheme()).toBe('light')
    })

    it('follows the system setting when nothing is stored', () => {
        mockPrefersDark(true)

        initTheme()

        expect(currentTheme()).toBe('dark')
    })
})
