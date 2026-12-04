import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AdminCards, AdminTable } from '@/components/admin/admins/AdminList'
import { useAdminRowActions } from '@/components/admin/admins/useAdminRowActions'
import AdminLayout from '@/components/layouts/AdminLayout'
import EmptyState from '@/components/shared/EmptyState'
import Pagination from '@/components/shared/Pagination'
import StatTiles from '@/components/shared/StatTiles'
import { useDebouncedVisit } from '@/lib/useDebouncedVisit'
import type { PaginatedData, User } from '@/types'

interface IndexProps {
    admins: PaginatedData<User>
    filters: { search?: string }
}

export default function Index({ admins, filters }: IndexProps) {
    const { t } = useTranslation('admin')
    const [search, setSearch] = useState(filters.search ?? '')
    const actions = useAdminRowActions()

    useDebouncedVisit('/admin/admins', { search })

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
