import { Link } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import { UserSummaryCells, UserSummaryRows } from '@/components/admin/UserSummary'
import ActionMenu from '@/components/shared/ActionMenu'
import UserCardHeader from '@/components/shared/UserCardHeader'
import UserCell from '@/components/shared/UserCell'
import type { User } from '@/types'
import type { AdminRowActions } from './useAdminRowActions'

interface AdminListProps {
    admins: User[]
    actions: AdminRowActions
}

export function AdminTable({ admins, actions }: AdminListProps) {
    const { t } = useTranslation('admin')

    return (
        <div className="ava-card d-none d-md-block">
            <div className="table-responsive">
                <table className="table mb-0">
                    <thead>
                        <tr>
                            <th>{t('table.name')}</th>
                            <th>{t('table.membership')}</th>
                            <th>{t('table.stage')}</th>
                            <th>{t('table.role')}</th>
                            <th>{t('table.status')}</th>
                            <th>{t('admins.table.granted')}</th>
                            <th />
                        </tr>
                    </thead>
                    <tbody>
                        {admins.map((user) => (
                            <tr key={user.id} role="button" className="cursor-pointer" onClick={() => actions.view(user)}>
                                <td>
                                    <Link
                                        href={`/admin/users/${user.id}`}
                                        className="text-reset text-decoration-none"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <UserCell user={user} />
                                    </Link>
                                </td>
                                <UserSummaryCells user={user} />
                                <td className="text-ava-muted text-tiny">{user.email_verified_at}</td>
                                <td className="text-end" onClick={(e) => e.stopPropagation()}>
                                    <ActionMenu
                                        items={[
                                            { label: t('actions.view'), icon: 'bi-eye', onClick: () => actions.view(user) },
                                            {
                                                label: t('actions.toggleActive'),
                                                icon: user.is_active ? 'bi-toggle2-on' : 'bi-toggle2-off',
                                                onClick: () => actions.toggle(user),
                                            },
                                            ...(actions.canRevoke(user)
                                                ? [
                                                      {
                                                          label: t('actions.revokeAdmin'),
                                                          icon: 'bi-shield-x',
                                                          danger: true,
                                                          disabled: actions.isSelf(user),
                                                          onClick: () => actions.revokeAdminAccess(user),
                                                      },
                                                  ]
                                                : []),
                                        ]}
                                    />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}

export function AdminCards({ admins, actions }: AdminListProps) {
    const { t } = useTranslation('admin')

    return (
        <div className="d-md-none">
            {admins.map((user) => (
                <div key={user.id} className="record-card cursor-pointer" role="button" onClick={() => actions.view(user)}>
                    <UserCardHeader user={user} />
                    <UserSummaryRows user={user} />

                    <div className="record-card-actions" onClick={(e) => e.stopPropagation()}>
                        <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => actions.view(user)}>
                            {t('actions.view')}
                        </button>
                        <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => actions.toggle(user)}>
                            {t('actions.toggleActive')}
                        </button>
                        {actions.canRevoke(user) && (
                            <button
                                type="button"
                                className="btn btn-sm btn-outline-primary"
                                disabled={actions.isSelf(user)}
                                onClick={() => actions.revokeAdminAccess(user)}
                            >
                                {t('actions.revokeAdmin')}
                            </button>
                        )}
                    </div>
                </div>
            ))}
        </div>
    )
}
