import { useTranslation } from 'react-i18next'
import { useGroupMembers } from '@/features/groups'
import AdminLayout from '@/shared/layouts/AdminLayout'
import AvatarInitials from '@/shared/ui/AvatarInitials'
import SectionHeader from '@/shared/ui/SectionHeader'
import type { Group, GroupMemberOption } from '@/types'

interface ShowProps {
    group: Group
    users: GroupMemberOption[]
}

export default function Show({ group, users }: ShowProps) {
    const { t } = useTranslation(['admin', 'common'])
    const { search, setSearch, filteredUsers, memberCount, toggleMembership } = useGroupMembers(group, users)

    return (
        <AdminLayout
            back={{ href: '/admin/groups', label: t('groupShow.backToGroups') }}
        >
            <section className="family-hero" aria-labelledby="group-title">
                <span className="family-hero-icon" aria-hidden="true">
                    <i className="bi bi-collection" />
                </span>
                <div className="min-w-0 flex-grow-1">
                    <h2 id="group-title" className="family-hero-title">
                        {group.name}
                    </h2>
                    {group.description && <p className="family-hero-desc">{group.description}</p>}
                    <span className="family-hero-chip">
                        <i className="bi bi-people" aria-hidden="true" />
                        {t('groupShow.memberCount', { count: memberCount })}
                    </span>
                </div>
            </section>

            <SectionHeader title={t('table.users')} />

            <div className="search-field mb-3">
                <i className="bi bi-search" aria-hidden="true" />
                <input
                    type="search"
                    className="form-control"
                    aria-label={t('groupShow.searchPlaceholder')}
                    placeholder={t('groupShow.searchPlaceholder')}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            <div className="ava-card">
                <ul className="list-group list-group-flush">
                    {filteredUsers.map((user) => (
                        <li
                            key={user.id}
                            className="list-group-item list-row"
                        >
                            <AvatarInitials name={user.name} size={38} />
                            <div className="min-w-0 flex-grow-1">
                                <div className="fw-semibold text-truncate">{user.name}</div>
                                <div className="text-ava-muted text-tiny text-truncate">
                                    {user.email && <>{user.email} &middot; </>}
                                    <span className="text-uppercase">{user.membership_code}</span>
                                </div>
                            </div>
                            <button
                                type="button"
                                className={`btn btn-sm text-nowrap ${user.is_member ? 'btn-outline-primary' : 'btn-primary'}`}
                                onClick={() => toggleMembership(user)}
                            >
                                {user.is_member ? t('actions.remove') : t('actions.add')}
                            </button>
                        </li>
                    ))}
                    {filteredUsers.length === 0 && (
                        <li className="list-group-item text-center text-ava-muted py-4">{t('search.noUsersMatch')}</li>
                    )}
                </ul>
            </div>
        </AdminLayout>
    )
}
