import { useTranslation } from 'react-i18next'
import ActionMenu from '@/shared/ui/ActionMenu'
import AddButton from '@/shared/ui/AddButton'
import AvatarInitials from '@/shared/ui/AvatarInitials'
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

/** One parent line: avatar and name, or a muted "not set". */
function ParentLine({ label, name }: { label: string; name: string | undefined }) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <div className="family-tile-parent">
            <span className="family-tile-role">{label}</span>
            {name ? (
                <span className="family-tile-person">
                    <AvatarInitials name={name} size={28} />
                    <span className="text-truncate">{name}</span>
                </span>
            ) : (
                <span className="text-ava-muted">{t('families.notSet')}</span>
            )}
        </div>
    )
}

/** One family as a card: its name, both parents, how many children, and the way in. The whole card opens it. */
export function FamilyTile({ family, onOpen, onRemove }: FamilyItemProps) {
    const { t } = useTranslation(['admin', 'common'])
    const children = family.children?.length ?? 0

    return (
        <article className="family-tile cursor-pointer" {...rowLinkHost}>
            <header className="family-tile-head">
                <span className="icon-tile icon-tile-sm" aria-hidden="true">
                    <i className="bi bi-house-heart" />
                </span>
                <h3 className="family-tile-name text-truncate">{family.display_name}</h3>
                <span {...rowIgnore}>
                    <ActionMenu
                        items={[{ label: t('common:actions.delete'), icon: 'bi-trash', danger: true, onClick: () => onRemove(family) }]}
                    />
                </span>
            </header>

            <ParentLine label={t('families.table.father')} name={family.father?.name} />
            <ParentLine label={t('families.table.mother')} name={family.mother?.name} />

            <footer className="family-tile-foot">
                <span className="role-chip">
                    <i className="bi bi-emoji-smile me-1" aria-hidden="true" />
                    {t('families.table.children')}: {children}
                </span>
                <button type="button" className="btn btn-sm btn-primary" onClick={() => onOpen(family)} {...rowLink}>
                    {t('families.manageMembers')}
                    <i className="bi bi-arrow-right ms-1" aria-hidden="true" />
                </button>
            </footer>
        </article>
    )
}
