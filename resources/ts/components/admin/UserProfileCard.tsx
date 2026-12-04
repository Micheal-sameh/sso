import { useTranslation } from 'react-i18next'
import AvatarInitials from '@/components/shared/AvatarInitials'
import RoleChip from '@/components/shared/RoleChip'
import StatusBadge from '@/components/shared/StatusBadge'
import { calculateAge, formatDateDMY } from '@/lib/date'
import { whatsAppUrl } from '@/lib/whatsapp'
import type { User } from '@/types'

/** The admin user page's header card: avatar, name, contact details and status chips. */
export default function UserProfileCard({ user }: { user: User }) {
    return (
        <div className="ava-card mb-4">
            <div className="card-accent card-accent-primary" />
            <div className="p-4 d-flex flex-column flex-sm-row align-items-sm-center gap-3">
                {user.avatar ? (
                    <img src={user.avatar} alt={user.name} width={80} height={80} className="rounded-circle object-fit-cover" />
                ) : (
                    <AvatarInitials name={user.name} size={80} />
                )}
                <div className="flex-grow-1 min-w-0">
                    <h3 className="mb-2">{user.name}</h3>
                    <ContactLine user={user} />
                    <StatusChips user={user} />
                </div>
            </div>
        </div>
    )
}

function ContactLine({ user }: { user: User }) {
    const { t } = useTranslation(['admin', 'common'])
    const dobAge = calculateAge(user.date_of_birth)

    return (
        <div className="text-ava-muted fs-6 mb-3 d-flex flex-wrap align-items-center gap-3">
            {user.email && (
                <span className="d-inline-flex align-items-center gap-1">
                    {user.email}
                    <a href={`mailto:${user.email}`} className="text-ava-muted" title={t('users.emailUser', { name: user.name })}>
                        <i className="bi bi-envelope" />
                    </a>
                </span>
            )}
            {user.phone && (
                <span className="d-inline-flex align-items-center gap-1">
                    {user.phone}
                    <a
                        href={whatsAppUrl(user.phone)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-success"
                        title={t('users.whatsappUser', { name: user.name })}
                    >
                        <i className="bi bi-whatsapp" />
                    </a>
                </span>
            )}
            <span className="d-inline-flex align-items-center gap-1">
                <i className="bi bi-cake2" />
                {formatDateDMY(user.date_of_birth) ?? t('users.dobNotSet')}
                {dobAge !== null && <span>&nbsp;{t('users.ageYears', { age: dobAge })}</span>}
            </span>
            {user.gender && (
                <span className="d-inline-flex align-items-center gap-1">
                    <i className={`bi ${user.gender === 'male' ? 'bi-gender-male' : 'bi-gender-female'}`} />
                    {t(`users.gender.${user.gender}`)}
                </span>
            )}
        </div>
    )
}

function StatusChips({ user }: { user: User }) {
    return (
        <div className="d-flex flex-wrap gap-2 chips-lg">
            <span className="code-chip text-uppercase">{user.membership_code}</span>
            <span className="role-chip">{user.stage.name}</span>
            <RoleChip role={user.role} />
            <StatusBadge status={user.is_active ? 'active' : 'revoked'} />
            <StatusBadge status={user.is_admin ? 'enabled' : 'disabled'} />
            {user.requires_data_update && <StatusBadge status="warning" />}
            {user.groups.map((group) => (
                <span key={group.id} className="scope-chip">
                    {group.name}
                </span>
            ))}
        </div>
    )
}
