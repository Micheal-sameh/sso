import { useTranslation } from 'react-i18next'
import AvatarInitials from '@/components/shared/AvatarInitials'
import PostForm from '@/components/shared/PostForm'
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
                <span className="dropdown-item-text d-flex align-items-center gap-2">
                    <i className="bi bi-check-circle-fill text-ava-secondary" />
                    <span className="text-truncate">{currentName}</span>
                    <span className="small text-ava-muted ms-auto">{t('userMenu.current')}</span>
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
                        <i className="bi bi-person-plus me-2" />
                        {t('userMenu.addAccount')}
                    </button>
                </PostForm>
            </li>
        </>
    )
}
