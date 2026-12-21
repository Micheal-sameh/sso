import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import AdminLayout from '@/shared/layouts/AdminLayout'
import { FamiliesHeaderActions, FamilyTile, useFamilyListActions } from '@/features/families'
import EmptyState from '@/shared/ui/EmptyState'
import StatTiles from '@/shared/ui/StatTiles'
import type { Family } from '@/types'

interface IndexProps {
    families: Family[]
    totalFamilies: number
}

export default function Index({ families, totalFamilies }: IndexProps) {
    const { t } = useTranslation(['admin', 'common'])
    const { open, create, remove, requireDataUpdateAll } = useFamilyListActions()

    const [query, setQuery] = useState('')
    const needle = query.trim().toLowerCase()
    const shown = needle
        ? families.filter((family) => [family.display_name, family.father?.name, family.mother?.name].some((value) => value?.toLowerCase().includes(needle)))
        : families
    const complete = families.filter((family) => family.father && family.mother).length
    const childCount = families.reduce((sum, family) => sum + (family.children?.length ?? 0), 0)

    return (
        <AdminLayout
            title={t('families.title')}
            action={<FamiliesHeaderActions onRequireDataUpdateAll={requireDataUpdateAll} onCreate={create} />}
        >
            <p className="text-ava-muted mb-3">{t('families.description')}</p>

            <StatTiles
                compact
                tiles={[
                    { label: t('families.stats.total'), value: totalFamilies },
                    { label: t('families.stats.complete'), value: complete },
                    { label: t('families.stats.incomplete'), value: families.length - complete },
                    { label: t('families.stats.children'), value: childCount },
                ]}
            />

            {families.length > 0 && (
                <div className="search-field mb-3">
                    <i className="bi bi-search" aria-hidden="true" />
                    <input
                        type="search"
                        className="form-control"
                        value={query}
                        placeholder={t('families.searchPlaceholder')}
                        aria-label={t('families.searchPlaceholder')}
                        onChange={(event) => setQuery(event.target.value)}
                    />
                </div>
            )}

            {families.length === 0 ? (
                <EmptyState icon="bi-house-heart" message={t('families.empty')} />
            ) : shown.length === 0 ? (
                <EmptyState icon="bi-search" message={t('families.noMatch')} />
            ) : (
                <div className="family-grid">
                    {shown.map((family) => (
                        <FamilyTile key={family.id} family={family} onOpen={open} onRemove={remove} />
                    ))}
                </div>
            )}
        </AdminLayout>
    )
}
