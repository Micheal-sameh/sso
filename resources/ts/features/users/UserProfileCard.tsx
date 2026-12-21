import { useTranslation } from 'react-i18next'
import { useCopyToClipboard } from '@/lib/useCopyToClipboard'
import AvatarInitials from '@/shared/ui/AvatarInitials'
import RoleChip from '@/shared/ui/RoleChip'
import StatusBadge from '@/shared/ui/StatusBadge'
import { calculateAge, formatDateDMY } from '@/lib/date'
import { whatsAppUrl } from '@/lib/whatsapp'
import type { User } from '@/types'

export interface HeroStat {
    label: string
    value: number
    icon: string
}

/** The admin user page's header card: avatar, name, contact details and status chips. */
export default function UserProfileCard({ user, stats = [] }: { user: User; stats?: HeroStat[] }) {
    return (
        <div className="ava-card profile-hero mb-4">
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
                {stats.length > 0 && (
                    <dl className="hero-stats">
                        {stats.map((stat) => (
                            <div key={stat.label} className="hero-stat">
                                <dt>
                                    <i className={`bi ${stat.icon}`} aria-hidden="true" />
                                    {stat.label}
                                </dt>
                                <dd>{stat.value}</dd>
                            </div>
                        ))}
                    </dl>
                )}
            </div>
        </div>
    )
}

function ContactLine({ user }: { user: User }) {
    const { t } = useTranslation(['admin', 'common'])
    const dobAge = calculateAge(user.date_of_birth)

    return (
        <ul className="profile-facts">
            {user.email && (
                <li className="profile-fact">
                    <i className="bi bi-envelope" aria-hidden="true" />
                    <a href={`mailto:${user.email}`} title={t('users.emailUser', { name: user.name })} dir="ltr">
                        {user.email}
                    </a>
                </li>
            )}
            {user.phone && (
                <li className="profile-fact">
                    <i className="bi bi-whatsapp text-success" aria-hidden="true" />
                    <a href={whatsAppUrl(user.phone)} target="_blank" rel="noopener noreferrer" title={t('users.whatsappUser', { name: user.name })} dir="ltr">
                        {user.phone}
                    </a>
                </li>
            )}
            <li className="profile-fact">
                <i className="bi bi-cake2" aria-hidden="true" />
                <span>
                    {formatDateDMY(user.date_of_birth) ?? t('users.dobNotSet')}
                    {dobAge !== null && <span className="text-ava-muted">&nbsp;· {t('users.ageYears', { age: dobAge })}</span>}
                </span>
            </li>
            {user.gender && (
                <li className="profile-fact">
                    <i className={`bi ${user.gender === 'male' ? 'bi-gender-male' : 'bi-gender-female'}`} aria-hidden="true" />
                    <span>{t(`users.gender.${user.gender}`)}</span>
                </li>
            )}
        </ul>
    )
}

/** The membership code as a chip that copies it to the clipboard when pressed. */
function CopyCodeChip({ code }: { code: string }) {
    const { t } = useTranslation(['admin', 'common'])
    const clipboard = useCopyToClipboard()
    const copied = clipboard.isCopied()

    return (
        <span className="code-chip code-copy text-uppercase">
            {code}
            <button
                type="button"
                className={`code-copy-btn${copied ? ' is-copied' : ''}`}
                title={t('users.copyMembershipCode')}
                aria-label={t('users.copyMembershipCode')}
                onClick={() => clipboard.copy(code).catch(() => undefined)}
            >
                <i className={`bi ${copied ? 'bi-check2' : 'bi-copy'}`} aria-hidden="true" />
            </button>
            <span className="visually-hidden" role="status">
                {copied ? t('actions.copied') : ''}
            </span>
        </span>
    )
}

function StatusChips({ user }: { user: User }) {
    return (
        <div className="d-flex flex-wrap gap-2 chips-lg profile-hero-chips">
            <CopyCodeChip code={user.membership_code} />
            <span className="role-chip">{user.stage.name}</span>
            <RoleChip role={user.role} />
            <StatusBadge status={user.is_active ? 'active' : 'revoked'} />
            {user.requires_data_update && <StatusBadge status="warning" />}
            {user.groups.map((group) => (
                <span key={group.id} className="scope-chip">
                    {group.name}
                </span>
            ))}
        </div>
    )
}
