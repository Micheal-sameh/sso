import { useTranslation } from 'react-i18next'
import { useGroupMembers } from '@/features/groups'
import SummaryCard from '@/shared/ui/SummaryCard'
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
            title={group.name}
            back={{ href: '/admin/groups', label: t('groupShow.backToGroups') }}
        >
            <SummaryCard bodyClassName="group-hero">
                <span className="icon-tile group-hero-icon" aria-hidden="true">
                    <i className="bi bi-collection" />
                </span>
                <div className="min-w-0">
                    {group.description && <p className="text-ava-muted mb-2">{group.description}</p>}
                    <span className="role-chip">{t('groupShow.memberCount', { count: memberCount })}</span>
                </div>
            </SummaryCard>

            <SectionHeader title={t('table.users')} />

            <input
                type="text"
                className="form-control mb-3"
                aria-label={t('groupShow.searchPlaceholder')}
                placeholder={t('groupShow.searchPlaceholder')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
            />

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
