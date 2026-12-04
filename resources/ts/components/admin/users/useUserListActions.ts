import { useState } from 'react'
import { router } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import { useConfirm } from '@/components/shared/ConfirmDialog'
import type { User } from '@/types'

export interface UserRowActions {
    toggle: (user: User) => void
    toggleAdminAccess: (user: User) => void
}

/** Per-user actions shared by the table and card views of the users list. */
export function useUserRowActions(): UserRowActions {
    const { t } = useTranslation('admin')
    const confirm = useConfirm()

    const toggle = (user: User) => {
        router.patch(`/admin/users/${user.id}/toggle`, {}, { preserveScroll: true })
    }

    const toggleAdminAccess = async (user: User) => {
        const message = user.is_admin
            ? t('users.confirmRevokeAdminAccess', { name: user.name })
            : t('users.confirmGrantAdminAccess', { name: user.name })

        if (await confirm(message, { confirmLabel: user.is_admin ? t('actions.revoke') : t('actions.grant') })) {
            router.patch(`/admin/users/${user.id}/toggle-admin-access`, {}, { preserveScroll: true })
        }
    }

    return { toggle, toggleAdminAccess }
}

/**
 * Selection covers the current page only; your own account can't be selected
 * because the server never applies a bulk action to it.
 */
export function useUserSelection(users: User[], ownId: number | undefined) {
    const [selected, setSelected] = useState<number[]>([])
    const [selectionUsers, setSelectionUsers] = useState(users)

    // A new list (another page, a search): drop selected users that are no longer shown.
    if (selectionUsers !== users) {
        setSelectionUsers(users)
        setSelected((prev) => prev.filter((id) => users.some((u) => u.id === id)))
    }

    const selectableIds = users.filter((u) => u.id !== ownId).map((u) => u.id)
    const allSelected = selectableIds.length > 0 && selectableIds.every((id) => selected.includes(id))

    const toggleSelected = (id: number) => {
        setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
    }

    const toggleAll = () => setSelected(allSelected ? [] : selectableIds)
    const clear = () => setSelected([])

    return { selected, selectableIds, allSelected, toggleSelected, toggleAll, clear }
}

/** Confirms, then activates or deactivates every selected user. */
export function useBulkSetActive(selected: number[], onSuccess: () => void) {
    const { t } = useTranslation('admin')
    const confirm = useConfirm()

    return async (active: boolean) => {
        const message = active
            ? t('users.bulk.confirmActivate', { count: selected.length })
            : t('users.bulk.confirmDeactivate', { count: selected.length })

        if (await confirm(message, { confirmLabel: active ? t('users.bulk.activate') : t('users.bulk.deactivate') })) {
            router.post('/admin/users/bulk-status', { ids: selected, active }, { preserveScroll: true, onSuccess })
        }
    }
}
