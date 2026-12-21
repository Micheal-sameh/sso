import { useTranslation } from 'react-i18next'
import { AdminCards, AdminTable, useAdminRowActions } from '@/features/admins'
import AdminLayout from '@/shared/layouts/AdminLayout'
import EmptyState from '@/shared/ui/EmptyState'
import Pagination from '@/shared/ui/Pagination'
import StatTiles from '@/shared/ui/StatTiles'
import { useDebouncedFilters } from '@/lib/useDebouncedFilters'
import type { PaginatedData, User } from '@/types'

interface IndexProps {
    admins: PaginatedData<User>
    filters: { search?: string }
}

export default function Index({ admins, filters }: IndexProps) {
    const { t } = useTranslation('admin')
    const { values, setFilter } = useDebouncedFilters('/admin/admins', { search: filters.search ?? '' })
    const actions = useAdminRowActions()

    const superAdminCount = admins.data.filter((u) => u.role === 'superadmin').length
    const adminCount = admins.data.filter((u) => u.role === 'admin').length

    return (
        <AdminLayout title={t('admins.title')}>
            <p className="text-ava-muted mb-4">{t('admins.description')}</p>

            <StatTiles
                compact
                tiles={[
                    { label: t('admins.stats.total'), value: admins.total },
                    { label: t('admins.stats.superAdminsPage'), value: superAdminCount },
                    { label: t('admins.stats.adminsPage'), value: adminCount },
                ]}
            />

            <div className="search-field mb-3">
                <i className="bi bi-search" aria-hidden="true" />
                <input
                    type="search"
                    className="form-control"
                    placeholder={t('search.byNameEmailMembership')}
                    value={values.search}
                    onChange={(e) => setFilter('search', e.target.value)}
                />
            </div>

            {admins.data.length === 0 ? (
                <EmptyState icon="bi-shield-check" message={t('admins.empty')} />
            ) : (
                <>
                    <AdminTable admins={admins.data} actions={actions} />
                    <AdminCards admins={admins.data} actions={actions} />
                </>
            )}

            <div className="mt-3">
                <Pagination pagination={admins} />
            </div>
        </AdminLayout>
    )
}
