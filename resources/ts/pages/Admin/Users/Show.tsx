import { useTranslation } from 'react-i18next'
import AdminLayout from '@/shared/layouts/AdminLayout'
import { UserAccountInfo, UserAdminActions, UserPasskeysPanel, UserFamilyPanel, UserProfileCard, BirthdayBanner, UserAccessPanels, UserShowHeaderActions, useUserShowActions } from '@/features/users'
import { isBirthdayToday } from '@/lib/date'
import type { PasskeySummary, SpecificClientAccess, Token, User, UserGroupOption } from '@/types'

interface ShowProps {
    viewedUser: User
    tokens: Token[]
    specificClients: SpecificClientAccess[]
    groups: UserGroupOption[]
    passkeys: PasskeySummary[]
}

export default function Show({ viewedUser, tokens, specificClients, groups, passkeys }: ShowProps) {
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

            <UserPasskeysPanel userId={viewedUser.id} passkeys={passkeys} />

            <UserAccessPanels user={viewedUser} tokens={tokens} specificClients={specificClients} groups={groups} />

            <UserFamilyPanel user={viewedUser} />
        </AdminLayout>
    )
}
