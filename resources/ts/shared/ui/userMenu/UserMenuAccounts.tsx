import { useTranslation } from 'react-i18next'
import AvatarInitials from '@/shared/ui/AvatarInitials'
import PostForm from '@/shared/ui/PostForm'
import type { SharedProps } from '@/types'

interface UserMenuAccountsProps {
    currentName: string
    otherAccounts: SharedProps['other_accounts']
}

/** The accounts signed in on this browser: the current one, switch buttons for the rest, and "add account". */
export default function UserMenuAccounts({ currentName, otherAccounts }: UserMenuAccountsProps) {
    const { t } = useTranslation('common')

    return (
        <>
            <li><h6 className="dropdown-header">{t('userMenu.accounts')}</h6></li>
            <li>
                <span className="dropdown-item-text user-menu-current">
                    <i className="bi bi-check-circle-fill" aria-hidden="true" />
                    <span className="text-truncate">{currentName}</span>
                    <span className="user-menu-pill">{t('userMenu.current')}</span>
                </span>
            </li>
            {otherAccounts.map((account) => (
                <li key={account.id}>
                    <PostForm action="/accounts/switch" fields={{ user_id: account.id }}>
                        <button type="submit" className="dropdown-item d-flex align-items-center gap-2 py-2">
                            <AvatarInitials name={account.name} size={32} />
                            <span className="min-w-0">
                                <span className="d-block fw-semibold text-truncate">{account.name}</span>
                                <span className="d-block small text-ava-muted text-truncate">{account.membership_code.toUpperCase()}</span>
                            </span>
                        </button>
                    </PostForm>
                </li>
            ))}
            <li>
                <PostForm action="/accounts/add">
                    <button type="submit" className="dropdown-item">
                        <span className="user-menu-icon">
                            <i className="bi bi-person-plus" aria-hidden="true" />
                        </span>
                        {t('userMenu.addAccount')}
                    </button>
                </PostForm>
            </li>
        </>
    )
}
