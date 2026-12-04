import type { ReactNode } from 'react'
import { Link } from '@inertiajs/react'
import AvatarInitials from '@/components/shared/AvatarInitials'
import { rowLink } from '@/lib/rowLink'

interface UserCardHeaderProps {
    user: { name: string; email?: string | null; avatar?: string | null }
    /** Shown before the avatar, such as a selection checkbox. */
    leading?: ReactNode
    /** Makes the name a link, and the link the card's primary control (see lib/rowLink). */
    href?: string
}

/** Avatar, name and email at the top of a mobile user card. */
export default function UserCardHeader({ user, leading, href }: UserCardHeaderProps) {
    return (
        <div className="d-flex align-items-center gap-3 mb-2">
            {leading}
            {user.avatar ? (
                <img src={user.avatar} alt={user.name} width={40} height={40} className="rounded-circle" />
            ) : (
                <AvatarInitials name={user.name} size={40} />
            )}
            <div className="min-w-0">
                <div className="fw-semibold text-truncate">
                    {href ? (
                        <Link href={href} className="text-reset text-decoration-none" {...rowLink}>
                            {user.name}
                        </Link>
                    ) : (
                        user.name
                    )}
                </div>
                <div className="text-ava-muted text-tiny text-truncate">{user.email}</div>
            </div>
        </div>
    )
}
