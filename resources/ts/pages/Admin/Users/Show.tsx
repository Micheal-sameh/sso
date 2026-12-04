import { useTranslation } from 'react-i18next'
import AdminLayout from '@/components/layouts/AdminLayout'
import UserAccountInfo from '@/components/admin/UserAccountInfo'
import UserAdminActions from '@/components/admin/UserAdminActions'
import UserFamilyPanel from '@/components/admin/UserFamilyPanel'
import UserProfileCard from '@/components/admin/UserProfileCard'
import { BirthdayBanner, UserAccessPanels, UserShowHeaderActions } from '@/components/admin/users/UserShowParts'
import { useUserShowActions } from '@/components/admin/users/useUserShowActions'
import { isBirthdayToday } from '@/lib/date'
import type { SpecificClientAccess, Token, User, UserGroupOption } from '@/types'

interface ShowProps {
    viewedUser: User
    tokens: Token[]
    specificClients: SpecificClientAccess[]
    groups: UserGroupOption[]
}

export default function Show({ viewedUser, tokens, specificClients, groups }: ShowProps) {
    const { t } = useTranslation(['admin', 'common'])
    const { activeToggleLabel, fetchLink, toggleActive } = useUserShowActions(viewedUser)

    return (
        <AdminLayout
            title={t('users.showTitle')}
            action={<UserShowHeaderActions user={viewedUser} activeToggleLabel={activeToggleLabel} onToggleActive={toggleActive} />}
        >
            {isBirthdayToday(viewedUser.date_of_birth) && <BirthdayBanner name={viewedUser.name} />}

            <UserProfileCard user={viewedUser} />

            <h5 className="mb-3">{t('users.accountInformation')}</h5>
            <UserAccountInfo user={viewedUser} />

            <h5 className="mb-3">{t('users.adminActions')}</h5>
            <UserAdminActions user={viewedUser} fetchLink={fetchLink} />

            <UserAccessPanels user={viewedUser} tokens={tokens} specificClients={specificClients} groups={groups} />

            <UserFamilyPanel user={viewedUser} />
        </AdminLayout>
    )
}
