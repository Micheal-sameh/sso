import { useTranslation } from 'react-i18next'
import AdminLayout from '@/components/layouts/AdminLayout'
import { FamiliesHeaderActions, FamilyCard, FamilyTableRow } from '@/components/admin/families/FamilyListItems'
import { useFamilyListActions } from '@/components/admin/families/useFamilyListActions'
import DataTable from '@/components/shared/DataTable'
import EmptyState from '@/components/shared/EmptyState'
import StatTiles from '@/components/shared/StatTiles'
import type { Family } from '@/types'

interface IndexProps {
    families: Family[]
    totalFamilies: number
}

export default function Index({ families, totalFamilies }: IndexProps) {
    const { t } = useTranslation(['admin', 'common'])
    const { open, create, remove, requireDataUpdateAll } = useFamilyListActions()

    return (
        <AdminLayout
            title={t('families.title')}
            action={<FamiliesHeaderActions onRequireDataUpdateAll={requireDataUpdateAll} onCreate={create} />}
        >
            <p className="text-ava-muted mb-3">{t('families.description')}</p>

            <StatTiles colClassName="col-md-4" tiles={[{ label: t('families.stats.total'), value: totalFamilies }]} />

            {/* Table view (md and up) */}
            <DataTable
                columns={[t('families.table.father'), t('families.table.mother'), t('families.table.children')]}
                footer={families.length === 0 && <EmptyState icon="bi-house-heart" message={t('families.empty')} />}
            >
                {families.map((family) => (
                    <FamilyTableRow key={family.id} family={family} onOpen={open} onRemove={remove} />
                ))}
            </DataTable>

            {/* Card view (below md) */}
            <div className="d-md-none">
                {families.map((family) => (
                    <FamilyCard key={family.id} family={family} onOpen={open} onRemove={remove} />
                ))}
                {families.length === 0 && (
                    <div className="ava-card text-center text-ava-muted py-4">{t('families.empty')}</div>
                )}
            </div>
        </AdminLayout>
    )
}
