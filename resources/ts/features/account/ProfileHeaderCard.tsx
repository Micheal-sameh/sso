import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import RoleChip from '@/shared/ui/RoleChip'
import StatusBadge from '@/shared/ui/StatusBadge'
import UserAvatar from '@/shared/ui/UserAvatar'
import { isBirthdayToday } from '@/lib/date'
import type { User } from '@/types'

/** Notices above the profile: data needs updating, and a birthday greeting. */
export function ProfileNotices({ user }: { user: User }) {
    const { t } = useTranslation('account')
    const isBirthday = isBirthdayToday(user.date_of_birth)

    return (
        <>
            {user.requires_data_update && (
                <div className="ava-card mb-4 p-3 d-flex align-items-start gap-2 border-warning">
                    <i className="bi bi-exclamation-triangle text-warning mt-1" />
                    <span>{t('profile.requiresDataUpdate')}</span>
                </div>
            )}

            {isBirthday && (
                <div className="ava-card mb-4 p-3 d-flex align-items-center gap-2">
                    <i className="bi bi-balloon-heart-fill text-ava-primary fs-4" />
                    <span className="fw-semibold">🎉 {t('profile.happyBirthday', { name: user.name })}</span>
                </div>
            )}
        </>
    )
}

/** Photo, membership code, name, role, status and groups. */
export default function ProfileHeaderCard({ user, action }: { user: User; action?: ReactNode }) {
    return (
        <div className="ava-card profile-hero mb-4">
            <div className="card-accent card-accent-primary" />
            <div className="p-4 d-flex flex-column flex-sm-row align-items-sm-center gap-3">
                <UserAvatar name={user.name} src={user.avatar} size={96} alt={user.name} className="rounded-circle object-fit-cover profile-hero-avatar" />
                <div className="min-w-0 flex-grow-1">
                    <h3 className="mb-2">{user.name}</h3>
                    <div className="d-flex flex-wrap gap-2 align-items-center">
                        <span className="code-chip text-uppercase">{user.membership_code}</span>
                        <span className="role-chip">{user.stage.name}</span>
                        <RoleChip role={user.role} />
                        <StatusBadge status={user.is_active ? 'active' : 'revoked'} />
                        {user.groups.map((group) => (
                            <span key={group.id} className="scope-chip">
                                {group.name}
                            </span>
                        ))}
                    </div>
                </div>
                {action && <div className="profile-hero-action">{action}</div>}
            </div>
        </div>
    )
}
