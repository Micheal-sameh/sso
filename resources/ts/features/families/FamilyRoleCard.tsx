import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import AvatarInitials from '@/shared/ui/AvatarInitials'
import SectionHeader from '@/shared/ui/SectionHeader'
import type { FamilyMemberSummary } from '@/types'

interface FamilyRoleCardProps {
    title: string
    /** The heading's change/add button, which opens or closes the picker. */
    pickerToggle: { label: string; onClick: () => void }
    className?: string
    picker: ReactNode
    children: ReactNode
}

/** Card frame for one family role: heading with a change/add button, the members, then the picker when open. */
export function FamilyRoleCard({ title, pickerToggle, className = '', picker, children }: FamilyRoleCardProps) {
    return (
        <section className={className}>
            <SectionHeader
                title={title}
                action={
                    <button type="button" className="btn btn-sm btn-outline-primary" onClick={pickerToggle.onClick}>
                        {pickerToggle.label}
                    </button>
                }
            />
            <div className="ava-card">
                {children}
                {picker && <div className="p-3 border-top">{picker}</div>}
            </div>
        </section>
    )
}

interface ParentMemberProps {
    member: FamilyMemberSummary | null
    onRemove: (userId: number) => void
}

export function ParentMember({ member, onRemove }: ParentMemberProps) {
    const { t } = useTranslation(['admin', 'common'])

    if (!member) {
        return <p className="empty-compact mb-0">{t('familyShow.notAssigned')}</p>
    }

    return (
        <div className="list-row position-relative">
            <AvatarInitials name={member.name} size={38} />
            <a href={`/admin/users/${member.id}`} className="fw-semibold stretched-link text-decoration-none text-truncate flex-grow-1">
                {member.name}
            </a>
            <button type="button" className="btn btn-sm btn-link text-danger position-relative" style={{ zIndex: 2 }} onClick={() => onRemove(member.id)}>
                {t('actions.remove')}
            </button>
        </div>
    )
}

interface ChildMembersProps {
    members: FamilyMemberSummary[]
    onRemove: (userId: number) => void
}

export function ChildMembers({ members, onRemove }: ChildMembersProps) {
    const { t } = useTranslation(['admin', 'common'])

    if (members.length === 0) {
        return <p className="empty-compact mb-0">{t('familyShow.noChildren')}</p>
    }

    return (
        <ul className="list-group list-group-flush">
            {members.map((child) => (
                <li key={child.id} className="list-group-item list-row position-relative">
                    <AvatarInitials name={child.name} size={38} />
                    <a href={`/admin/users/${child.id}`} className="stretched-link text-decoration-none text-truncate flex-grow-1">
                        {child.name}
                    </a>
                    <button type="button" className="btn btn-sm btn-link text-danger position-relative" style={{ zIndex: 2 }} onClick={() => onRemove(child.id)}>
                        {t('actions.remove')}
                    </button>
                </li>
            ))}
        </ul>
    )
}
