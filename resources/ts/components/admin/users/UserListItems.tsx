import type { SyntheticEvent } from 'react'
import { router } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import { UserSummaryCells, UserSummaryRows } from '@/components/admin/UserSummary'
import ActionMenu from '@/components/shared/ActionMenu'
import RecordCardRow from '@/components/shared/RecordCardRow'
import StatusBadge from '@/components/shared/StatusBadge'
import UserCardHeader from '@/components/shared/UserCardHeader'
import UserCell from '@/components/shared/UserCell'
import type { User } from '@/types'
import type { UserRowActions } from './useUserListActions'

/** Props shared by the table row (md and up) and the card (below md). */
export interface UserListItemProps {
    user: User
    /** The row is the signed-in admin's own account. */
    isSelf: boolean
    canManageAdminAccess: boolean
    checked: boolean
    onToggleSelected: (id: number) => void
    actions: UserRowActions
}

const stopPropagation = (e: SyntheticEvent) => e.stopPropagation()

function AdminAccessBadge({ user }: { user: User }) {
    return <StatusBadge status={user.is_admin ? 'enabled' : 'disabled'} />
}

export function UserTableRow({ user, isSelf, canManageAdminAccess, checked, onToggleSelected, actions }: UserListItemProps) {
    const { t } = useTranslation('admin')

    const adminAccessItem = {
        label: user.is_admin ? t('actions.revokeAdmin') : t('actions.grantAdmin'),
        icon: user.is_admin ? 'bi-shield-check' : 'bi-shield-plus',
        disabled: isSelf,
        title: isSelf ? t('users.cantChangeOwnAdminAccess') : undefined,
        onClick: () => actions.toggleAdminAccess(user),
    }

    const menuItems = [
        {
            label: t('actions.editUser'),
            icon: 'bi-pencil',
            onClick: () => router.visit(`/admin/users/${user.id}/edit`),
        },
        {
            label: t('actions.toggleActive'),
            icon: user.is_active ? 'bi-toggle2-on' : 'bi-toggle2-off',
            onClick: () => actions.toggle(user),
        },
        ...(canManageAdminAccess ? [adminAccessItem] : []),
    ]

    return (
        <tr role="button" className="cursor-pointer" onClick={() => router.visit(`/admin/users/${user.id}`)}>
            <td className="table-check-col" onClick={stopPropagation}>
                <input
                    type="checkbox"
                    className="form-check-input"
                    aria-label={t('users.bulk.selectUser', { name: user.name })}
                    checked={checked}
                    disabled={isSelf}
                    title={isSelf ? t('users.bulk.ownAccountSkipped') : undefined}
                    onChange={() => onToggleSelected(user.id)}
                />
            </td>
            <td>
                <UserCell user={user} />
            </td>
            <UserSummaryCells user={user} />
            <td>
                <AdminAccessBadge user={user} />
            </td>
            <td className="text-end" onClick={stopPropagation}>
                <ActionMenu items={menuItems} />
            </td>
        </tr>
    )
}

export function UserCard({ user, isSelf, canManageAdminAccess, checked, onToggleSelected, actions }: UserListItemProps) {
    const { t } = useTranslation('admin')

    return (
        <div className="record-card cursor-pointer" role="button" onClick={() => router.visit(`/admin/users/${user.id}`)}>
            <UserCardHeader
                user={user}
                leading={
                    <input
                        type="checkbox"
                        className="form-check-input mt-0"
                        aria-label={t('users.bulk.selectUser', { name: user.name })}
                        checked={checked}
                        disabled={isSelf}
                        onClick={stopPropagation}
                        onChange={() => onToggleSelected(user.id)}
                    />
                }
            />
            <UserSummaryRows user={user} />
            <RecordCardRow label={t('users.table.adminAccess')}>
                <AdminAccessBadge user={user} />
            </RecordCardRow>

            <div className="record-card-actions" onClick={stopPropagation}>
                <button
                    type="button"
                    className="btn btn-sm btn-outline-primary"
                    title={t('actions.editUser')}
                    onClick={() => router.visit(`/admin/users/${user.id}/edit`)}
                >
                    <i className="bi bi-pencil" />
                </button>
                <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => actions.toggle(user)}>
                    {t('actions.toggleActive')}
                </button>
                {canManageAdminAccess && (
                    <button
                        type="button"
                        className="btn btn-sm btn-outline-primary"
                        disabled={isSelf}
                        onClick={() => actions.toggleAdminAccess(user)}
                    >
                        {user.is_admin ? t('actions.revokeAdmin') : t('actions.grantAdmin')}
                    </button>
                )}
            </div>
        </div>
    )
}
