import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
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
        <div className={`ava-card p-3 ${className}`.trim()}>
            <div className="d-flex justify-content-between align-items-center mb-2">
                <h5 className="mb-0">{title}</h5>
                <button type="button" className="btn btn-sm btn-outline-primary" onClick={pickerToggle.onClick}>
                    {pickerToggle.label}
                </button>
            </div>
            {children}
            {picker}
        </div>
    )
}

interface ParentMemberProps {
    member: FamilyMemberSummary | null
    onRemove: (userId: number) => void
}

export function ParentMember({ member, onRemove }: ParentMemberProps) {
    const { t } = useTranslation(['admin', 'common'])

    if (!member) {
        return <p className="text-ava-muted mb-0">{t('familyShow.notAssigned')}</p>
    }

    return (
        <div className="d-flex justify-content-between align-items-center">
            <a href={`/admin/users/${member.id}`} className="fw-semibold">
                {member.name}
            </a>
            <button type="button" className="btn btn-sm btn-link text-danger" onClick={() => onRemove(member.id)}>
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
        return <p className="text-ava-muted mb-0">{t('familyShow.noChildren')}</p>
    }

    return (
        <ul className="list-group list-group-flush">
            {members.map((child) => (
                <li key={child.id} className="list-group-item d-flex justify-content-between align-items-center px-0">
                    <a href={`/admin/users/${child.id}`}>{child.name}</a>
                    <button type="button" className="btn btn-sm btn-link text-danger" onClick={() => onRemove(child.id)}>
                        {t('actions.remove')}
                    </button>
                </li>
            ))}
        </ul>
    )
}
