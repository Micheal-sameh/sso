import { Link, router } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import { UserSummaryRows } from './UserSummary'
import AvatarInitials from '@/shared/ui/AvatarInitials'
import RoleChip from '@/shared/ui/RoleChip'
import ActionMenu from '@/shared/ui/ActionMenu'
import RecordCardRow from '@/shared/ui/RecordCardRow'
import StatusBadge from '@/shared/ui/StatusBadge'
import UserCardHeader from '@/shared/ui/UserCardHeader'
import type { User } from '@/types'
import { rowIgnore, rowLink, rowLinkHost } from '@/lib/rowLink'
import type { UserRowActions } from './useUserListActions'

/** Props shared by the table row (md and up) and the card (below md). */
export interface UserListItemProps {
    user: User
    access: UserItemAccess
    selection: UserItemSelection
    actions: UserRowActions
}

/** What the signed-in admin may do to this row. */
export interface UserItemAccess {
    /** The row is the signed-in admin's own account. */
    isSelf: boolean
    canManageAdminAccess: boolean
}

/** The row's bulk-selection checkbox state. */
export interface UserItemSelection {
    checked: boolean
    toggle: (id: number) => void
}

/** Avatar with an active/inactive dot, the name, and the membership code and email on one muted line. */
function UserIdentity({ user }: { user: User }) {
    const { t } = useTranslation(['admin', 'common'])
    const status = t(user.is_active ? 'common:statusBadge.active' : 'common:statusBadge.revoked')

    return (
        <div className="user-cell">
            <span className="avatar-wrap">
                {user.avatar ? (
                    <img src={user.avatar} alt="" width={40} height={40} className="rounded-circle" />
                ) : (
                    <AvatarInitials name={user.name} size={40} />
                )}
                <span className={`status-dot ${user.is_active ? 'is-active' : 'is-inactive'}`} title={status} />
                <span className="visually-hidden">{status}</span>
            </span>
            <div className="min-w-0">
                <div className="fw-semibold text-truncate">{user.name}</div>
                <div className="user-cell-meta">
                    <span className="meta-code">{user.membership_code}</span>
                    {user.email && <span className="text-truncate">{user.email}</span>}
                </div>
            </div>
        </div>
    )
}

/** The role, plus a small shield only when the user can open the admin panel. */
function RoleCell({ user }: { user: User }) {
    const { t } = useTranslation('admin')

    return (
        <div className="d-flex align-items-center gap-2">
            <RoleChip role={user.role} />
            {user.is_admin && (
                <span className="admin-badge" title={t('users.table.adminAccess')}>
                    <i className="bi bi-shield-check" aria-hidden="true" />
                    {t('users.table.adminAccess')}
                </span>
            )}
        </div>
    )
}

function AdminAccessBadge({ user }: { user: User }) {
    return <StatusBadge status={user.is_admin ? 'enabled' : 'disabled'} neutral={!user.is_admin} />
}

export function UserTableRow({ user, access, selection, actions }: UserListItemProps) {
    const { t } = useTranslation(['admin', 'common'])
    const { isSelf, canManageAdminAccess } = access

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
            label: user.is_active ? t('users.bulk.deactivate') : t('users.bulk.activate'),
            icon: user.is_active ? 'bi-slash-circle' : 'bi-check-circle',
            onClick: () => actions.toggle(user),
        },
        ...(canManageAdminAccess ? [adminAccessItem] : []),
    ]

    return (
        <tr className={`cursor-pointer${user.is_active ? '' : ' row-inactive'}`} {...rowLinkHost}>
            <td className="table-check-col" {...rowIgnore}>
                <input
                    type="checkbox"
                    className="form-check-input"
                    aria-label={t('users.bulk.selectUser', { name: user.name })}
                    checked={selection.checked}
                    disabled={isSelf}
                    title={isSelf ? t('users.bulk.ownAccountSkipped') : undefined}
                    onChange={() => selection.toggle(user.id)}
                />
            </td>
            <td>
                <Link href={`/admin/users/${user.id}`} className="text-reset text-decoration-none" {...rowLink}>
                    <UserIdentity user={user} />
                </Link>
            </td>
            <td className="text-ava-muted">{user.stage.name}</td>
            <td>
                <RoleCell user={user} />
            </td>
            <td>
                <span className={`status-text ${user.is_active ? 'is-active' : 'is-inactive'}`}>
                    <span className="status-pill-dot" />
                    {t(user.is_active ? 'common:statusBadge.active' : 'common:statusBadge.revoked')}
                </span>
            </td>
            <td className="text-end" {...rowIgnore}>
                <ActionMenu items={menuItems} collapse />
            </td>
        </tr>
    )
}

export function UserCard({ user, access, selection, actions }: UserListItemProps) {
    const { t } = useTranslation('admin')
    const { isSelf, canManageAdminAccess } = access

    return (
        <div className={`record-card cursor-pointer${user.is_active ? '' : ' row-inactive'}`} {...rowLinkHost}>
            <UserCardHeader
                user={user}
                href={`/admin/users/${user.id}`}
                leading={
                    <input
                        type="checkbox"
                        className="form-check-input mt-0"
                        aria-label={t('users.bulk.selectUser', { name: user.name })}
                        checked={selection.checked}
                        disabled={isSelf}
                        onChange={() => selection.toggle(user.id)}
                    />
                }
            />
            <UserSummaryRows user={user} />
            <RecordCardRow label={t('users.table.adminAccess')}>
                <AdminAccessBadge user={user} />
            </RecordCardRow>

            <div className="record-card-actions" {...rowIgnore}>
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
