import { router, usePage } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import { useConfirm } from '@/components/shared/ConfirmDialog'
import type { SharedProps, User } from '@/types'

export interface AdminRowActions {
    view: (user: User) => void
    toggle: (user: User) => void
    revokeAdminAccess: (user: User) => void
    /** Superadmins can't be revoked, and only users who manage admin access see the action. */
    canRevoke: (user: User) => boolean
    /** You can't revoke your own access. */
    isSelf: (user: User) => boolean
}

/** Per-admin actions shared by the table and card views of the admins list. */
export function useAdminRowActions(): AdminRowActions {
    const { t } = useTranslation('admin')
    const { auth } = usePage<SharedProps>().props
    const confirm = useConfirm()

    const view = (user: User) => {
        router.visit(`/admin/users/${user.id}`)
    }

    const toggle = (user: User) => {
        router.patch(`/admin/users/${user.id}/toggle`, {}, { preserveScroll: true })
    }

    const revokeAdminAccess = async (user: User) => {
        if (await confirm(t('admins.confirmRevoke', { name: user.name }), { confirmLabel: t('actions.revoke') })) {
            router.patch(`/admin/users/${user.id}/toggle-admin-access`, {}, { preserveScroll: true })
        }
    }

    const canRevoke = (user: User) => Boolean(auth.user?.can_manage_admin_access && user.role !== 'superadmin')
    const isSelf = (user: User) => user.id === auth.user?.id

    return { view, toggle, revokeAdminAccess, canRevoke, isSelf }
}
