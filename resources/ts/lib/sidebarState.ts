const STORAGE_KEY = 'ava-sidebar-collapsed'

export function isSidebarCollapsed(): boolean {
    try {
        return localStorage.getItem(STORAGE_KEY) === '1'
    } catch {
        return false
    }
}

/** Sets <html data-sidebar>, which the stylesheet reads to pick the wide sidebar or the icon rail. */
export function applySidebarCollapsed(collapsed: boolean): void {
    document.documentElement.dataset.sidebar = collapsed ? 'collapsed' : 'expanded'
    try {
        localStorage.setItem(STORAGE_KEY, collapsed ? '1' : '0')
    } catch {
        // Private mode / blocked storage: the choice just won't persist.
    }
}

export function initSidebarState(): void {
    document.documentElement.dataset.sidebar = isSidebarCollapsed() ? 'collapsed' : 'expanded'
}
