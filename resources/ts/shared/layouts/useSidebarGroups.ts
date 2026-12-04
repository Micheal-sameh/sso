import { useState } from 'react'

const COLLAPSED_GROUPS_KEY = 'admin-sidebar-collapsed-groups'

function readCollapsedGroups(): Record<string, boolean> {
    try {
        const raw = localStorage.getItem(COLLAPSED_GROUPS_KEY)
        return raw ? JSON.parse(raw) : {}
    } catch {
        return {}
    }
}

/** Which sidebar groups are collapsed, remembered across page loads in localStorage. */
export function useSidebarGroups() {
    const [collapsed, setCollapsed] = useState<Record<string, boolean>>(readCollapsedGroups)

    const toggleGroup = (id: string) => {
        setCollapsed((prev) => {
            const next = { ...prev, [id]: !prev[id] }
            try {
                localStorage.setItem(COLLAPSED_GROUPS_KEY, JSON.stringify(next))
            } catch {
                // localStorage unavailable, ignore
            }
            return next
        })
    }

    return {
        isCollapsed: (id: string) => !!collapsed[id],
        toggleGroup,
    }
}
