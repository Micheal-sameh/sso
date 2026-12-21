import { Link } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import UserAvatar from '@/shared/ui/UserAvatar'
import type { SharedUser } from '@/types'

/** The signed-in user's summary at the top of the account menu, plus the admin link. */
export default function UserMenuProfile({ user }: { user: SharedUser }) {
    const { t } = useTranslation('common')

    return (
        <>
            <li className="user-menu-profile">
                <UserAvatar name={user.name} src={user.avatar} size={52} className="rounded-circle user-menu-avatar" />
                <div className="min-w-0">
                    <div className="user-menu-name text-truncate">{user.name}</div>
                    {user.email && <div className="user-menu-email text-truncate">{user.email}</div>}
                    <span className="user-menu-code">{user.membership_code.toUpperCase()}</span>
                </div>
            </li>
            <li>
                <Link href="/account" className="dropdown-item">
                    <span className="user-menu-icon">
                        <i className="bi bi-person-circle" aria-hidden="true" />
                    </span>
                    {t('nav.account')}
                </Link>
            </li>
            {user.is_admin && (
                <li>
                    <Link href="/admin/users" className="dropdown-item">
                        <span className="user-menu-icon">
                            <i className="bi bi-gear" aria-hidden="true" />
                        </span>
                        {t('nav.adminConsole')}
                    </Link>
                </li>
            )}
        </>
    )
}
