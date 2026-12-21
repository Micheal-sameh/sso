import { useTranslation } from 'react-i18next'
import ActionMenu from '@/shared/ui/ActionMenu'
import AddButton from '@/shared/ui/AddButton'
import RecordCardRow from '@/shared/ui/RecordCardRow'
import { rowIgnore, rowLink, rowLinkHost } from '@/lib/rowLink'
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
        <button type="button" className="btn btn-sm btn-primary" onClick={() => onOpen(family)} {...rowLink}>
            <i className="bi bi-people me-1" />
            {t('families.manageMembers')}
        </button>
    )
}

/** One family as a table row (md and up). */
export function FamilyTableRow({ family, onOpen, onRemove }: FamilyItemProps) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <tr className="cursor-pointer" {...rowLinkHost}>
            <td className="fw-semibold">
                <span className="d-flex align-items-center gap-3">
                    <span className="icon-tile icon-tile-sm" aria-hidden="true">
                        <i className="bi bi-house-heart" />
                    </span>
                    {family.father?.name ?? t('families.notSet')}
                </span>
            </td>
            <td className="text-ava-muted">{family.mother?.name ?? t('families.notSet')}</td>
            <td>
                <span className="role-chip">{family.children?.length ?? 0}</span>
            </td>
            <td className="text-nowrap" {...rowIgnore}>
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
        <div className="record-card cursor-pointer" {...rowLinkHost}>
            <RecordCardRow label={t('families.table.father')}>
                <span className="text-ava-muted">{family.father?.name ?? t('families.notSet')}</span>
            </RecordCardRow>
            <RecordCardRow label={t('families.table.mother')}>
                <span className="text-ava-muted">{family.mother?.name ?? t('families.notSet')}</span>
            </RecordCardRow>
            <RecordCardRow label={t('families.table.children')}>
                <span className="text-ava-muted">{family.children?.length ?? 0}</span>
            </RecordCardRow>

            <div className="record-card-actions" {...rowIgnore}>
                <ManageMembersButton family={family} onOpen={onOpen} />
                <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onRemove(family)}>
                    {t('common:actions.delete')}
                </button>
            </div>
        </div>
    )
}
