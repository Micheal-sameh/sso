import { useState } from 'react'
import { router, usePage } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import UserBulkBar from '@/components/admin/users/UserBulkBar'
import UserListFilters from '@/components/admin/users/UserListFilters'
import { UserCard, UserTableRow, type UserListItemProps } from '@/components/admin/users/UserListItems'
import { useBulkSetActive, useUserRowActions, useUserSelection } from '@/components/admin/users/useUserListActions'
import AdminLayout from '@/components/layouts/AdminLayout'
import AddButton from '@/components/shared/AddButton'
import Pagination from '@/components/shared/Pagination'
import StatTiles from '@/components/shared/StatTiles'
import { useDebouncedVisit } from '@/lib/useDebouncedVisit'
import type { PaginatedData, SharedProps, Stage, User } from '@/types'

interface IndexProps {
    users: PaginatedData<User>
    stages: Stage[]
    filters: { search?: string; role?: string; stage_id?: string }
}

export default function Index({ users, stages, filters }: IndexProps) {
    const { t } = useTranslation('admin')
    const [search, setSearch] = useState(filters.search ?? '')
    const [role, setRole] = useState(filters.role ?? '')
    const [stageId, setStageId] = useState(filters.stage_id ?? '')
    const { auth } = usePage<SharedProps>().props
    const ownId = auth.user?.id
    const canManageAdminAccess = Boolean(auth.user?.can_manage_admin_access)

    useDebouncedVisit('/admin/users', { search, role, stage_id: stageId })

    const actions = useUserRowActions()
    const selection = useUserSelection(users.data, ownId)
    const bulkSetActive = useBulkSetActive(selection.selected, selection.clear)

    const itemProps = (user: User): UserListItemProps => ({
        user,
        isSelf: user.id === ownId,
        canManageAdminAccess,
        checked: selection.selected.includes(user.id),
        onToggleSelected: selection.toggleSelected,
        actions,
    })

    const countWhere = (predicate: (u: User) => boolean) => users.data.filter(predicate).length

    return (
        <AdminLayout
            title={t('users.indexTitle')}
            action={<AddButton label={t('users.createUser')} onClick={() => router.visit('/admin/users/create')} />}
        >
            <StatTiles
                colClassName="col-6 col-md-3"
                tiles={[
                    { label: t('users.stats.totalUsers'), value: users.total },
                    { label: t('users.stats.activePage'), value: countWhere((u) => u.is_active) },
                    { label: t('users.stats.superAdminsPage'), value: countWhere((u) => u.role === 'superadmin') },
                    { label: t('users.stats.adminsPage'), value: countWhere((u) => u.role === 'admin') },
                ]}
            />

            <UserListFilters
                search={search}
                role={role}
                stageId={stageId}
                stages={stages}
                onSearchChange={setSearch}
                onRoleChange={setRole}
                onStageChange={setStageId}
            />

            <UserBulkBar count={selection.selected.length} onSetActive={bulkSetActive} onClear={selection.clear} />

            {/* Table view (md and up) */}
            <div className="ava-card d-none d-md-block">
                <div className="table-responsive">
                    <table className="table mb-0">
                        <thead>
                            <tr>
                                <th className="table-check-col">
                                    <input
                                        type="checkbox"
                                        className="form-check-input"
                                        aria-label={t('users.bulk.selectAll')}
                                        checked={selection.allSelected}
                                        disabled={selection.selectableIds.length === 0}
                                        onChange={selection.toggleAll}
                                    />
                                </th>
                                <th>{t('table.name')}</th>
                                <th>{t('table.membership')}</th>
                                <th>{t('table.stage')}</th>
                                <th>{t('table.role')}</th>
                                <th>{t('table.status')}</th>
                                <th>{t('users.table.adminAccess')}</th>
                                <th />
                            </tr>
                        </thead>
                        <tbody>
                            {users.data.map((user) => (
                                <UserTableRow key={user.id} {...itemProps(user)} />
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Card view (below md) */}
            <div className="d-md-none">
                {users.data.map((user) => (
                    <UserCard key={user.id} {...itemProps(user)} />
                ))}
            </div>

            <div className="mt-3">
                <Pagination pagination={users} />
            </div>
        </AdminLayout>
    )
}
