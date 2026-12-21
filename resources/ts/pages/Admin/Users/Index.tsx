import { router, usePage } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import { UserBulkBar, UserListFilters, UserCard, UserTableRow, useBulkSetActive, useUserRowActions, useUserSelection, type UserFilterValues, type UserListItemProps } from '@/features/users'
import AdminLayout from '@/shared/layouts/AdminLayout'
import AddButton from '@/shared/ui/AddButton'
import DataTable from '@/shared/ui/DataTable'
import EmptyState from '@/shared/ui/EmptyState'
import Pagination from '@/shared/ui/Pagination'
import StatTiles from '@/shared/ui/StatTiles'
import { useDebouncedFilters } from '@/lib/useDebouncedFilters'
import type { PaginatedData, SharedProps, Stage, User } from '@/types'

interface IndexProps {
    users: PaginatedData<User>
    stages: Stage[]
    filters: { search?: string; role?: string; stage_id?: string }
}

export default function Index({ users, stages, filters }: IndexProps) {
    const { t } = useTranslation('admin')
    const filterState = useDebouncedFilters<UserFilterValues>('/admin/users', {
        search: filters.search ?? '',
        role: filters.role ?? '',
        stage_id: filters.stage_id ?? '',
    })
    const { auth } = usePage<SharedProps>().props
    const ownId = auth.user?.id
    const canManageAdminAccess = Boolean(auth.user?.can_manage_admin_access)

    const actions = useUserRowActions()
    const selection = useUserSelection(users.data, ownId)
    const bulkSetActive = useBulkSetActive(selection.selected, selection.clear)

    const itemProps = (user: User): UserListItemProps => ({
        user,
        access: { isSelf: user.id === ownId, canManageAdminAccess },
        selection: { checked: selection.selected.includes(user.id), toggle: selection.toggleSelected },
        actions,
    })

    const firstShown = (users.current_page - 1) * users.per_page + 1
    const empty = users.data.length === 0 && <EmptyState icon="bi-people" message={t('users.empty')} />

    const countWhere = (predicate: (u: User) => boolean) => users.data.filter(predicate).length

    return (
        <AdminLayout
            title={t('users.indexTitle')}
            action={<AddButton label={t('users.createUser')} onClick={() => router.visit('/admin/users/create')} />}
        >
            <StatTiles
                compact
                colClassName="col-6 col-md-3"
                tiles={[
                    { label: t('users.stats.totalUsers'), value: users.total },
                    { label: t('users.stats.activePage'), value: countWhere((u) => u.is_active) },
                    { label: t('users.stats.superAdminsPage'), value: countWhere((u) => u.role === 'superadmin') },
                    { label: t('users.stats.adminsPage'), value: countWhere((u) => u.role === 'admin') },
                ]}
            />

            <UserListFilters
                values={filterState.values}
                stages={stages}
                onChange={filterState.setFilter}
                onClear={() => (Object.keys(filterState.values) as (keyof UserFilterValues)[]).forEach((key) => filterState.setFilter(key, ''))}
            />

            {users.total > 0 && (
                <p className="list-summary">
                    {t('users.showing', { from: firstShown, to: firstShown + users.data.length - 1, total: users.total })}
                </p>
            )}

            <UserBulkBar count={selection.selected.length} onSetActive={bulkSetActive} onClear={selection.clear} />

            {/* Table view (md and up) */}
            <DataTable
                fit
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
                columns={[t('table.name'), t('table.stage'), t('table.role'), t('table.status')]}
                footer={empty}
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
                {empty}
            </div>

            <div className="mt-3">
                <Pagination pagination={users} />
            </div>
        </AdminLayout>
    )
}
