import { useTranslation } from 'react-i18next'
import ActionMenu from '@/components/shared/ActionMenu'
import AddButton from '@/components/shared/AddButton'
import RecordCardRow from '@/components/shared/RecordCardRow'
import type { Family } from '@/types'

interface FamilyItemProps {
    family: Family
    onOpen: (family: Family) => void
    onRemove: (family: Family) => void
}

/** The require-data-update-for-all and add-family buttons in the page header. */
export function FamiliesHeaderActions({ onRequireDataUpdateAll, onCreate }: { onRequireDataUpdateAll: () => void; onCreate: () => void }) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <div className="d-flex gap-2">
            <button type="button" className="btn btn-outline-danger btn-sm" onClick={onRequireDataUpdateAll}>
                <i className="bi bi-exclamation-triangle" />
                <span className="d-none d-sm-inline ms-1">{t('families.requireDataUpdateAll')}</span>
            </button>
            <AddButton label={t('families.addFamily')} onClick={onCreate} />
        </div>
    )
}

function ManageMembersButton({ family, onOpen }: Pick<FamilyItemProps, 'family' | 'onOpen'>) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <button type="button" className="btn btn-sm btn-primary" onClick={() => onOpen(family)}>
            <i className="bi bi-people me-1" />
            {t('families.manageMembers')}
        </button>
    )
}

/** One family as a table row (md and up). */
export function FamilyTableRow({ family, onOpen, onRemove }: FamilyItemProps) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <tr role="button" className="cursor-pointer" onClick={() => onOpen(family)}>
            <td className="fw-semibold">{family.father?.name ?? t('families.notSet')}</td>
            <td className="text-ava-muted">{family.mother?.name ?? t('families.notSet')}</td>
            <td className="text-ava-muted">{family.children?.length ?? 0}</td>
            <td className="text-nowrap" onClick={(e) => e.stopPropagation()}>
                <div className="d-flex align-items-center justify-content-end gap-2">
                    <ManageMembersButton family={family} onOpen={onOpen} />
                    <ActionMenu
                        items={[{ label: t('common:actions.delete'), icon: 'bi-trash', danger: true, onClick: () => onRemove(family) }]}
                    />
                </div>
            </td>
        </tr>
    )
}

/** One family as a card (below md). */
export function FamilyCard({ family, onOpen, onRemove }: FamilyItemProps) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <div className="record-card cursor-pointer" role="button" onClick={() => onOpen(family)}>
            <RecordCardRow label={t('families.table.father')}>
                <span className="text-ava-muted">{family.father?.name ?? t('families.notSet')}</span>
            </RecordCardRow>
            <RecordCardRow label={t('families.table.mother')}>
                <span className="text-ava-muted">{family.mother?.name ?? t('families.notSet')}</span>
            </RecordCardRow>
            <RecordCardRow label={t('families.table.children')}>
                <span className="text-ava-muted">{family.children?.length ?? 0}</span>
            </RecordCardRow>

            <div className="record-card-actions" onClick={(e) => e.stopPropagation()}>
                <ManageMembersButton family={family} onOpen={onOpen} />
                <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onRemove(family)}>
                    {t('common:actions.delete')}
                </button>
            </div>
        </div>
    )
}
