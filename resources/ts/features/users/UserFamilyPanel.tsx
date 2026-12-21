import { useTranslation } from 'react-i18next'
import AvatarInitials from '@/shared/ui/AvatarInitials'
import EmptyCard from '@/shared/ui/EmptyCard'
import SectionHeader from '@/shared/ui/SectionHeader'
import type { User } from '@/types'

interface FamilyMember {
    id: number
    name: string
    role: 'father' | 'mother' | 'child'
}

/** Everyone in the user's family except the user themselves. */
function otherFamilyMembers(user: User): FamilyMember[] {
    if (!user.family) {
        return []
    }

    return [
        user.family.father && { ...user.family.father, role: 'father' as const },
        user.family.mother && { ...user.family.mother, role: 'mother' as const },
        ...user.family.children.map((child) => ({ ...child, role: 'child' as const })),
    ].filter((member): member is FamilyMember => member !== null && member !== undefined && member.id !== user.id)
}

/** The admin user page's family section. */
export default function UserFamilyPanel({ user }: { user: User }) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <section>
            <SectionHeader
                title={t('users.info.family')}
                action={
                    user.family && (
                        <a href={`/admin/families/${user.family.id}`} className="btn btn-sm btn-outline-primary">
                            <i className="bi bi-people me-1" />
                            {t('families.manageMembers')}
                        </a>
                    )
                }
            />

            <FamilyMembers user={user} />
        </section>
    )
}

function FamilyMembers({ user }: { user: User }) {
    const { t } = useTranslation(['admin', 'common'])
    const members = otherFamilyMembers(user)

    if (!user.family) {
        return <EmptyCard compact icon="bi-house-heart" message={t('users.info.noFamily')} />
    }

    if (members.length === 0) {
        return <EmptyCard compact message={t('users.info.noOtherFamilyMembers')} />
    }

    return (
        <div className="ava-card">
            <ul className="list-group list-group-flush">
                {members.map((member) => (
                    <li key={member.id} className="list-group-item list-row position-relative">
                        <AvatarInitials name={member.name} size={38} />
                        <a href={`/admin/users/${member.id}`} className="fw-semibold stretched-link text-decoration-none text-truncate flex-grow-1">
                            {member.name}
                        </a>
                        <span className="role-chip">{t(`familyShow.${member.role}`)}</span>
                    </li>
                ))}
            </ul>
        </div>
    )
}
