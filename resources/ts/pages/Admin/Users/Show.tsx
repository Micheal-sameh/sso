import { useTranslation } from 'react-i18next'
import AdminLayout from '@/shared/layouts/AdminLayout'
import SectionHeader from '@/shared/ui/SectionHeader'
import { UserAccountInfo, UserAdminActions, UserPasskeysPanel, UserFamilyPanel, UserProfileCard, BirthdayBanner, UserAccessPanels, UserShowHeaderActions, useUserShowActions } from '@/features/users'
import { isBirthdayToday } from '@/lib/date'
import type { PasskeySummary, SpecificClientAccess, Token, User, UserGroupOption, UserServiceOption } from '@/types'

interface ShowProps {
    viewedUser: User
    tokens: Token[]
    specificClients: SpecificClientAccess[]
    groups: UserGroupOption[]
    services: UserServiceOption[]
    passkeys: PasskeySummary[]
}

/**
 * Who the user is and what they can reach on the left; the levers an admin
 * pulls (password, MFA, unlock, passkeys) together on the right.
 */
export default function Show({ viewedUser, tokens, specificClients, groups, services, passkeys }: ShowProps) {
    const { t } = useTranslation(['admin', 'common'])
    const { activeToggleLabel, fetchLink, toggleActive } = useUserShowActions(viewedUser)

    return (
        <AdminLayout
            title={t('users.showTitle')}
            back={{ href: '/admin/users', label: t('users.backToUsers') }}
            action={<UserShowHeaderActions user={viewedUser} activeToggleLabel={activeToggleLabel} onToggleActive={toggleActive} />}
        >
            {isBirthdayToday(viewedUser.date_of_birth) && <BirthdayBanner name={viewedUser.name} />}

            <UserProfileCard user={viewedUser} />

            <div className="row g-4">
                <div className="col-xl-7 d-flex flex-column gap-4">
                    <section>
                        <SectionHeader title={t('users.accountInformation')} />
                        <UserAccountInfo user={viewedUser} />
                    </section>
                    <UserAccessPanels user={viewedUser} tokens={tokens} specificClients={specificClients} groups={groups} services={services} />
                    <UserFamilyPanel user={viewedUser} />
                </div>

                <div className="col-xl-5 d-flex flex-column gap-4">
                    <section>
                        <SectionHeader title={t('users.adminActions')} />
                        <UserAdminActions user={viewedUser} fetchLink={fetchLink} />
                    </section>
                    <UserPasskeysPanel userId={viewedUser.id} passkeys={passkeys} />
                </div>
            </div>
        </AdminLayout>
    )
}
