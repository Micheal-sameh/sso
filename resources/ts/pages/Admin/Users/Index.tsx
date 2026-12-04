import { useState } from 'react'
import { router, usePage } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import UserBulkBar from '@/components/admin/users/UserBulkBar'
import UserListFilters, { type UserFilterValues } from '@/components/admin/users/UserListFilters'
import { UserCard, UserTableRow, type UserListItemProps } from '@/components/admin/users/UserListItems'
import { useBulkSetActive, useUserRowActions, useUserSelection } from '@/components/admin/users/useUserListActions'
import AdminLayout from '@/components/layouts/AdminLayout'
import AddButton from '@/components/shared/AddButton'
import DataTable from '@/components/shared/DataTable'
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
    const [filterValues, setFilterValues] = useState<UserFilterValues>({
        search: filters.search ?? '',
        role: filters.role ?? '',
        stage_id: filters.stage_id ?? '',
    })
    const { auth } = usePage<SharedProps>().props
    const ownId = auth.user?.id
    const canManageAdminAccess = Boolean(auth.user?.can_manage_admin_access)

    useDebouncedVisit('/admin/users', { ...filterValues })

    const actions = useUserRowActions()
    const selection = useUserSelection(users.data, ownId)
    const bulkSetActive = useBulkSetActive(selection.selected, selection.clear)

    const itemProps = (user: User): UserListItemProps => ({
        user,
        access: { isSelf: user.id === ownId, canManageAdminAccess },
        selection: { checked: selection.selected.includes(user.id), toggle: selection.toggleSelected },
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
                values={filterValues}
                stages={stages}
                onChange={(key, value) => setFilterValues((current) => ({ ...current, [key]: value }))}
            />

            <UserBulkBar count={selection.selected.length} onSetActive={bulkSetActive} onClear={selection.clear} />

            {/* Table view (md and up) */}
            <DataTable
                leadingHead={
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
                }
                columns={[
                    t('table.name'),
                    t('table.membership'),
                    t('table.stage'),
                    t('table.role'),
                    t('table.status'),
                    t('users.table.adminAccess'),
                ]}
            >
                {users.data.map((user) => (
                    <UserTableRow key={user.id} {...itemProps(user)} />
                ))}
            </DataTable>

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
