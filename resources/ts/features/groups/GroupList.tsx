import { router } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import CollectionTile from '@/shared/ui/CollectionTile'
import EmptyState from '@/shared/ui/EmptyState'
import type { Group } from '@/types'

interface GroupListProps {
    groups: Group[]
    /** Shown when there is nothing to list; defaults to the "none yet" text. */
    emptyMessage?: string
    onEdit: (group: Group) => void
    onDelete: (group: Group) => void
}

/** The groups as cards with their member count; the whole card opens the member list. */
export function GroupTiles({ groups, emptyMessage, onEdit, onDelete }: GroupListProps) {
    const { t } = useTranslation(['admin', 'common'])

    if (groups.length === 0) {
        return <EmptyState icon="bi-collection" message={emptyMessage ?? t('groups.empty')} />
    }

    return (
        <div className="collection-grid">
            {groups.map((group) => (
                <CollectionTile
                    key={group.id}
                    icon="bi-collection"
                    name={group.name}
                    abbreviation={group.abbreviation}
                    description={group.description}
                    openLabel={t('groups.manageUsers')}
                    onOpen={() => router.visit(`/admin/groups/${group.id}`)}
                    menu={[
                        { label: t('common:actions.edit'), icon: 'bi-pencil', onClick: () => onEdit(group) },
                        { label: t('common:actions.delete'), icon: 'bi-trash', danger: true, onClick: () => onDelete(group) },
                    ]}
                    facts={
                        <span className="role-chip">
                            <i className="bi bi-people me-1" aria-hidden="true" />
                            {t('table.users')}: {group.users_count ?? 0}
                        </span>
                    }
                />
            ))}
        </div>
    )
}
