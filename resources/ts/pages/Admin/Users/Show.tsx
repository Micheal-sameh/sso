import { useState } from 'react'
import type { KeyboardEvent } from 'react'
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

const TABS = [
    { id: 'overview', icon: 'bi-person-lines-fill' },
    { id: 'access', icon: 'bi-grid' },
    { id: 'security', icon: 'bi-shield-lock' },
] as const

type TabId = (typeof TABS)[number]['id']

const tabFromHash = (): TabId => TABS.find((item) => `#${item.id}` === window.location.hash)?.id ?? 'overview'

/**
 * A profile header, then three tabs: who the user is (overview), what they can
 * reach (access), and the levers an admin pulls (password, MFA, unlock, passkeys).
 */
export default function Show({ viewedUser, tokens, specificClients, groups, services, passkeys }: ShowProps) {
    const { t } = useTranslation(['admin', 'common'])
    const { activeToggleLabel, fetchLink, toggleActive } = useUserShowActions(viewedUser)
    const [tab, setTab] = useState<TabId>(tabFromHash)

    const selectTab = (id: TabId) => {
        setTab(id)
        window.history.replaceState(null, '', id === 'overview' ? window.location.pathname + window.location.search : `#${id}`)
    }

    /** Arrow keys move between tabs, as a tablist should. */
    const onTabKey = (event: KeyboardEvent, id: TabId) => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
        if (!step) return
        const rtl = document.documentElement.dir === 'rtl'
        const next = TABS[(TABS.findIndex((item) => item.id === id) + (rtl ? -step : step) + TABS.length) % TABS.length]
        selectTab(next.id)
        document.getElementById(`user-tab-${next.id}`)?.focus()
    }

    return (
        <AdminLayout
            title={t('users.showTitle')}
            back={{ href: '/admin/users', label: t('users.backToUsers') }}
            action={<UserShowHeaderActions user={viewedUser} activeToggleLabel={activeToggleLabel} onToggleActive={toggleActive} />}
        >
            {isBirthdayToday(viewedUser.date_of_birth) && <BirthdayBanner name={viewedUser.name} />}

            <UserProfileCard
                user={viewedUser}
                stats={[
                    { label: t('users.heroStats.apps'), value: tokens.length, icon: 'bi-plug' },
                    { label: t('users.heroStats.groups'), value: viewedUser.groups.length, icon: 'bi-collection' },
                    { label: t('users.heroStats.services'), value: services.filter((service) => service.role !== null).length, icon: 'bi-journal-bookmark' },
                ]}
            />

            <div className="profile-tabs" role="tablist" aria-label={t('users.tabs.label')}>
                {TABS.map((item) => (
                    <button
                        key={item.id}
                        type="button"
                        role="tab"
                        id={`user-tab-${item.id}`}
                        aria-selected={tab === item.id}
                        aria-controls={`user-panel-${item.id}`}
                        tabIndex={tab === item.id ? 0 : -1}
                        className={`profile-tab${tab === item.id ? ' is-active' : ''}`}
                        onClick={() => selectTab(item.id)}
                        onKeyDown={(event) => onTabKey(event, item.id)}
                    >
                        <i className={`bi ${item.icon}`} aria-hidden="true" />
                        {t(`users.tabs.${item.id}`)}
                    </button>
                ))}
            </div>

            <div role="tabpanel" id={`user-panel-${tab}`} aria-labelledby={`user-tab-${tab}`} className="mt-4">
                {tab === 'overview' && (
                    <div className="row g-4">
                        <div className="col-xl-7">
                            <SectionHeader title={t('users.accountInformation')} />
                            <UserAccountInfo user={viewedUser} />
                        </div>
                        <div className="col-xl-5">
                            <UserFamilyPanel user={viewedUser} />
                        </div>
                    </div>
                )}

                {tab === 'access' && (
                    <UserAccessPanels user={viewedUser} tokens={tokens} specificClients={specificClients} groups={groups} services={services} />
                )}

                {tab === 'security' && (
                    <div className="row g-4">
                        <div className="col-xl-7">
                            <SectionHeader title={t('users.adminActions')} />
                            <UserAdminActions user={viewedUser} fetchLink={fetchLink} />
                        </div>
                        <div className="col-xl-5">
                            <UserPasskeysPanel userId={viewedUser.id} passkeys={passkeys} />
                        </div>
                    </div>
                )}
            </div>
        </AdminLayout>
    )
}
