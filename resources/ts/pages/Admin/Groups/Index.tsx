import { useTranslation } from 'react-i18next'
import { GroupFormModal, GroupTiles, type GroupForm } from '@/features/groups'
import AdminLayout from '@/shared/layouts/AdminLayout'
import AddButton from '@/shared/ui/AddButton'
import ListSearch from '@/shared/ui/ListSearch'
import Pagination from '@/shared/ui/Pagination'
import StatTiles from '@/shared/ui/StatTiles'
import { useCrudModal } from '@/lib/useCrudModal'
import { useDebouncedFilters } from '@/lib/useDebouncedFilters'
import type { Group, PaginatedData } from '@/types'

interface IndexProps {
    groups: PaginatedData<Group>
    /** Counts over every group, not just the page shown. */
    totals: { groups: number; users: number }
    filters: { search?: string }
}

const emptyForm: GroupForm = { name: '', abbreviation: '', description: '' }

export default function Index({ groups, totals, filters }: IndexProps) {
    const { t } = useTranslation(['admin', 'common'])
    const filterState = useDebouncedFilters('/admin/groups', { search: filters.search ?? '' })
    const crud = useCrudModal<Group, GroupForm>({
        url: '/admin/groups',
        initialData: emptyForm,
        toFormData: (group) => ({ name: group.name, abbreviation: group.abbreviation ?? '', description: group.description ?? '' }),
        confirmDeleteKey: 'groups.confirmDelete',
    })

    return (
        <AdminLayout
            title={t('groups.title')}
            action={<AddButton label={t('groups.addGroup')} onClick={crud.openCreateModal} />}
        >
            <p className="text-ava-muted mb-3">{t('groups.description')}</p>

            <StatTiles
                compact
                tiles={[
                    { label: t('groups.title'), value: totals.groups },
                    { label: t('table.users'), value: totals.users },
                ]}
            />

            <ListSearch
                value={filterState.values.search}
                onChange={(value) => filterState.setFilter('search', value)}
                label={t('groups.search')}
                placeholder={t('groups.searchPlaceholder')}
            />

            {groups.total > 0 && (
                <p className="list-summary">
                    {t('groups.showing', { from: (groups.current_page - 1) * groups.per_page + 1, to: (groups.current_page - 1) * groups.per_page + groups.data.length, total: groups.total })}
                </p>
            )}

            <GroupTiles
                groups={groups.data}
                emptyMessage={filters.search ? t('groups.noMatch') : undefined}
                onEdit={crud.openEditModal}
                onDelete={crud.remove}
            />

            <div className="mt-3">
                <Pagination pagination={groups} />
            </div>

            {crud.showModal && (
                <GroupFormModal crud={crud} />
            )}
        </AdminLayout>
    )
}
