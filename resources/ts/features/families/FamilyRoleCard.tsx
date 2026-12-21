import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import AvatarInitials from '@/shared/ui/AvatarInitials'
import SectionHeader from '@/shared/ui/SectionHeader'
import type { FamilyMemberSummary } from '@/types'

interface FamilyRoleCardProps {
    title: string
    /** The heading's change/add button, which opens or closes the picker. Omitted while an empty slot has its own button. */
    pickerToggle?: { label: string; onClick: () => void }
    /** Shown next to the title, e.g. how many children. */
    count?: number
    className?: string
    picker: ReactNode
    children: ReactNode
}

/** Card frame for one family role: heading with a change/add button, the members, then the picker when open. */
export function FamilyRoleCard({ title, pickerToggle, count, className = '', picker, children }: FamilyRoleCardProps) {
    return (
        <section className={`d-flex flex-column ${className}`.trim()}>
            <SectionHeader
                title={count === undefined ? title : `${title} · ${count}`}
                action={
                    pickerToggle && (
                        <button type="button" className="btn btn-sm btn-outline-primary" onClick={pickerToggle.onClick}>
                            {pickerToggle.label}
                        </button>
                    )
                }
            />
            <div className="ava-card flex-grow-1">
                {children}
                {picker && <div className="p-3 border-top">{picker}</div>}
            </div>
        </section>
    )
}

/** A dashed placeholder for a role nobody holds yet, with the button that starts assigning it. */
function EmptySlot({ icon, message, action }: { icon: string; message: string; action: { label: string; onClick: () => void } }) {
    return (
        <div className="family-slot-empty">
            <i className={`bi ${icon}`} aria-hidden="true" />
            <span>{message}</span>
            <button type="button" className="btn btn-sm btn-outline-primary" onClick={action.onClick}>
                <i className="bi bi-plus-lg me-1" aria-hidden="true" />
                {action.label}
            </button>
        </div>
    )
}

/** One member tile: big avatar, name linking to the user, and a remove button. */
function MemberTile({ member, onRemove }: { member: FamilyMemberSummary; onRemove: (userId: number) => void }) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <div className="family-member position-relative">
            <AvatarInitials name={member.name} size={52} />
            <a href={`/admin/users/${member.id}`} className="family-member-name stretched-link text-decoration-none text-truncate">
                {member.name}
            </a>
            <button
                type="button"
                className="action-icon-btn is-danger position-relative"
                style={{ zIndex: 2 }}
                title={t('actions.remove')}
                aria-label={`${t('actions.remove')} ${member.name}`}
                onClick={() => onRemove(member.id)}
            >
                <i className="bi bi-x-lg" aria-hidden="true" />
            </button>
        </div>
    )
}

interface ParentMemberProps {
    member: FamilyMemberSummary | null
    onRemove: (userId: number) => void
    icon: string
    onAssign: () => void
}

export function ParentMember({ member, onRemove, icon, onAssign }: ParentMemberProps) {
    const { t } = useTranslation(['admin', 'common'])

    if (!member) {
        return <EmptySlot icon={icon} message={t('familyShow.notAssigned')} action={{ label: t('familyShow.assign'), onClick: onAssign }} />
    }

    return <MemberTile member={member} onRemove={onRemove} />
}

interface ChildMembersProps {
    members: FamilyMemberSummary[]
    onRemove: (userId: number) => void
    onAdd: () => void
}

export function ChildMembers({ members, onRemove, onAdd }: ChildMembersProps) {
    const { t } = useTranslation(['admin', 'common'])

    if (members.length === 0) {
        return <EmptySlot icon="bi-emoji-smile" message={t('familyShow.noChildren')} action={{ label: t('actions.add'), onClick: onAdd }} />
    }

    return (
        <div className="family-children">
            {members.map((child) => (
                <MemberTile key={child.id} member={child} onRemove={onRemove} />
            ))}
        </div>
    )
}
