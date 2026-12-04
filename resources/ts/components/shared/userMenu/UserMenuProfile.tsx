import { Link } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import UserAvatar from '@/components/shared/UserAvatar'
import type { SharedUser } from '@/types'

/** The signed-in user's summary at the top of the account menu, plus the admin link. */
export default function UserMenuProfile({ user }: { user: SharedUser }) {
    const { t } = useTranslation('common')

    return (
        <>
            <li className="px-3 py-2">
                <div className="d-flex align-items-center gap-2">
                    <UserAvatar name={user.name} src={user.avatar} size={44} />
                    <div className="min-w-0">
                        <div className="fw-semibold text-truncate">{user.name}</div>
                        {user.email && <div className="small text-ava-muted text-truncate">{user.email}</div>}
                        <div className="small text-ava-muted">{user.membership_code.toUpperCase()}</div>
                    </div>
                </div>
            </li>
            {user.is_admin && (
                <li>
                    <Link href="/admin/users" className="dropdown-item">
                        <i className="bi bi-gear me-2" />
                        {t('nav.adminConsole')}
                    </Link>
                </li>
            )}
        </>
    )
}
