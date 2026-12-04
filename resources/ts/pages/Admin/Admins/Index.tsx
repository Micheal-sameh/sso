import { useState } from 'react'
import { Link, router, usePage } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import { UserSummaryCells, UserSummaryRows } from '@/components/admin/UserSummary'
import AdminLayout from '@/components/layouts/AdminLayout'
import ActionMenu from '@/components/shared/ActionMenu'
import { useConfirm } from '@/components/shared/ConfirmDialog'
import EmptyState from '@/components/shared/EmptyState'
import UserCell from '@/components/shared/UserCell'
import Pagination from '@/components/shared/Pagination'
import StatTiles from '@/components/shared/StatTiles'
import UserCardHeader from '@/components/shared/UserCardHeader'
import { useDebouncedVisit } from '@/lib/useDebouncedVisit'
import type { PaginatedData, SharedProps, User } from '@/types'

interface IndexProps {
    admins: PaginatedData<User>
    filters: { search?: string }
}

export default function Index({ admins, filters }: IndexProps) {
    const { t } = useTranslation('admin')
    const [search, setSearch] = useState(filters.search ?? '')
    const { auth } = usePage<SharedProps>().props
    const confirm = useConfirm()

    useDebouncedVisit('/admin/admins', { search })

    const toggle = (user: User) => {
        router.patch(`/admin/users/${user.id}/toggle`, {}, { preserveScroll: true })
    }

    const revokeAdminAccess = async (user: User) => {
        if (await confirm(t('admins.confirmRevoke', { name: user.name }), { confirmLabel: t('actions.revoke') })) {
            router.patch(`/admin/users/${user.id}/toggle-admin-access`, {}, { preserveScroll: true })
        }
    }

    const superAdminCount = admins.data.filter((u) => u.role === 'superadmin').length
    const adminCount = admins.data.filter((u) => u.role === 'admin').length

    return (
        <AdminLayout title={t('admins.title')}>
            <p className="text-ava-muted mb-4">{t('admins.description')}</p>

            <StatTiles
                tiles={[
                    { label: t('admins.stats.total'), value: admins.total },
                    { label: t('admins.stats.superAdminsPage'), value: superAdminCount },
                    { label: t('admins.stats.adminsPage'), value: adminCount },
                ]}
            />

            <div className="mb-3">
                <input
                    className="form-control"
                    placeholder={t('search.byNameEmailMembership')}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            {admins.data.length === 0 ? (
                <EmptyState icon="bi-shield-check" message={t('admins.empty')} />
            ) : (
                <>
                    {/* Table view (md and up) */}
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
                                    {admins.data.map((user) => (
                                        <tr
                                            key={user.id}
                                            role="button"
                                            className="cursor-pointer"
                                            onClick={() => router.visit(`/admin/users/${user.id}`)}
                                        >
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
                                                        {
                                                            label: t('actions.view'),
                                                            icon: 'bi-eye',
                                                            onClick: () => router.visit(`/admin/users/${user.id}`),
                                                        },
                                                        {
                                                            label: t('actions.toggleActive'),
                                                            icon: user.is_active ? 'bi-toggle2-on' : 'bi-toggle2-off',
                                                            onClick: () => toggle(user),
                                                        },
                                                        ...(auth.user?.can_manage_admin_access && user.role !== 'superadmin'
                                                            ? [
                                                                  {
                                                                      label: t('actions.revokeAdmin'),
                                                                      icon: 'bi-shield-x',
                                                                      danger: true,
                                                                      disabled: user.id === auth.user?.id,
                                                                      onClick: () => revokeAdminAccess(user),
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

                    {/* Card view (below md) */}
                    <div className="d-md-none">
                        {admins.data.map((user) => (
                            <div
                                key={user.id}
                                className="record-card cursor-pointer"
                                role="button"
                                onClick={() => router.visit(`/admin/users/${user.id}`)}
                            >
                                <UserCardHeader user={user} />
                                <UserSummaryRows user={user} />

                                <div className="record-card-actions" onClick={(e) => e.stopPropagation()}>
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-outline-primary"
                                        onClick={() => router.visit(`/admin/users/${user.id}`)}
                                    >
                                        {t('actions.view')}
                                    </button>
                                    <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => toggle(user)}>
                                        {t('actions.toggleActive')}
                                    </button>
                                    {auth.user?.can_manage_admin_access && user.role !== 'superadmin' && (
                                        <button
                                            type="button"
                                            className="btn btn-sm btn-outline-primary"
                                            disabled={user.id === auth.user?.id}
                                            onClick={() => revokeAdminAccess(user)}
                                        >
                                            {t('actions.revokeAdmin')}
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </>
            )}

            <div className="mt-3">
                <Pagination pagination={admins} />
            </div>
        </AdminLayout>
    )
}
