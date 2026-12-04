import type { ReactNode } from 'react'
import AvatarInitials from '@/components/shared/AvatarInitials'

interface UserCardHeaderProps {
    user: { name: string; email?: string | null; avatar?: string | null }
    /** Shown before the avatar, such as a selection checkbox. */
    leading?: ReactNode
}

/** Avatar, name and email at the top of a mobile user card. */
export default function UserCardHeader({ user, leading }: UserCardHeaderProps) {
    return (
        <div className="d-flex align-items-center gap-3 mb-2">
            {leading}
            {user.avatar ? (
                <img src={user.avatar} alt={user.name} width={40} height={40} className="rounded-circle" />
            ) : (
                <AvatarInitials name={user.name} size={40} />
            )}
            <div className="min-w-0">
                <div className="fw-semibold text-truncate">{user.name}</div>
                <div className="text-ava-muted text-tiny text-truncate">{user.email}</div>
            </div>
        </div>
    )
}
