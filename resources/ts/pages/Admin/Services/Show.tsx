import { useTranslation } from 'react-i18next'
import { ServiceMemberFilters, useServiceMembers } from '@/features/services'
import AdminLayout from '@/shared/layouts/AdminLayout'
import AvatarInitials from '@/shared/ui/AvatarInitials'
import SectionHeader from '@/shared/ui/SectionHeader'
import type { Group, Service, ServiceMemberOption, ServiceRole, Stage } from '@/types'

interface ShowProps {
    service: Service
    users: ServiceMemberOption[]
    stages: Pick<Stage, 'id' | 'name'>[]
    groups: Pick<Group, 'id' | 'name'>[]
    servants_count: number
    students_count: number
}

const ROLES: ServiceRole[] = ['servant', 'student']

export default function Show({ service, users, stages, groups, servants_count, students_count }: ShowProps) {
    const { t } = useTranslation(['admin', 'common'])
    const { search, setSearch, filters, setFilter, filteredUsers, isFiltered, clearFilters, toggleRole } = useServiceMembers(
        service,
        users,
    )

    return (
        <AdminLayout
            back={{ href: '/admin/services', label: t('serviceShow.backToServices') }}
        >
            <section className="family-hero" aria-labelledby="service-title">
                <span className="family-hero-icon" aria-hidden="true">
                    <i className="bi bi-journal-bookmark" />
                </span>
                <div className="min-w-0 flex-grow-1">
                    <h2 id="service-title" className="family-hero-title">
                        {service.name}
                    </h2>
                    {service.description && <p className="family-hero-desc">{service.description}</p>}
                    <div className="d-flex flex-wrap gap-2">
                        <span className="family-hero-chip">
                            <i className="bi bi-person-workspace" aria-hidden="true" />
                            {t('serviceShow.servantCount', { count: servants_count })}
                        </span>
                        <span className="family-hero-chip">
                            <i className="bi bi-mortarboard" aria-hidden="true" />
                            {t('serviceShow.studentCount', { count: students_count })}
                        </span>
                    </div>
                </div>
            </section>

            <SectionHeader title={t('table.users')} />
            <p className="text-ava-muted text-tiny mb-2">{t('serviceShow.showing', { shown: filteredUsers.length, total: users.length })}</p>

            <ServiceMemberFilters
                search={search}
                onSearch={setSearch}
                filters={filters}
                onFilter={setFilter}
                stages={stages}
                groups={groups}
                isFiltered={isFiltered}
                onClear={clearFilters}
            />

            <div className="ava-card">
                <ul className="list-group list-group-flush">
                    {filteredUsers.map((user) => (
                        <li key={user.id} className="list-group-item list-row">
                            <AvatarInitials name={user.name} size={38} />
                            <div className="min-w-0 flex-grow-1">
                                <div className="fw-semibold text-truncate">{user.name}</div>
                                <div className="text-ava-muted text-tiny text-truncate">
                                    {user.email && <>{user.email} &middot; </>}
                                    <span className="text-uppercase">{user.membership_code}</span>
                                </div>
                            </div>
                            <div className="d-flex gap-2" role="group" aria-label={t('serviceShow.roleFor', { name: user.name })}>
                                {ROLES.map((role) => (
                                    <button
                                        key={role}
                                        type="button"
                                        className={`btn btn-sm text-nowrap ${user.role === role ? 'btn-primary' : 'btn-outline-primary'}`}
                                        aria-pressed={user.role === role}
                                        onClick={() => toggleRole(user, role)}
                                    >
                                        {t(`serviceShow.roles.${role}`)}
                                    </button>
                                ))}
                            </div>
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
