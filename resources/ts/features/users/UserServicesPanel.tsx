import { useState } from 'react'
import { router } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import EmptyCard from '@/shared/ui/EmptyCard'
import SectionHeader from '@/shared/ui/SectionHeader'
import type { ServiceRole, User, UserServiceOption } from '@/types'

const ROLES: ServiceRole[] = ['servant', 'student']

interface UserServicesPanelProps {
    user: User
    services: UserServiceOption[]
}

/**
 * The services the user is in and their role in each. "Manage services" opens
 * every service with a servant / student switch, to add, change or remove them.
 */
export function UserServicesPanel({ user, services }: UserServicesPanelProps) {
    const { t } = useTranslation('admin')
    const [managing, setManaging] = useState(false)

    /** Picking the role the user already has takes them out of the service; the other one switches them. */
    const toggleRole = (service: UserServiceOption, role: ServiceRole) => {
        const url = `/admin/users/${user.id}/services/${service.id}`

        if (service.role === role) {
            router.delete(url, { preserveScroll: true })
        } else {
            router.put(url, { role }, { preserveScroll: true })
        }
    }

    const joined = services.filter((service) => service.role !== null)
    const rows = managing ? services : joined

    return (
        <section>
            <SectionHeader
                title={t('users.info.services')}
                action={
                    services.length > 0 && (
                        <button
                            type="button"
                            className={`btn btn-sm ${managing ? 'btn-primary' : 'btn-outline-primary'}`}
                            onClick={() => setManaging((value) => !value)}
                        >
                            <i className={`bi ${managing ? 'bi-check2' : 'bi-pencil'} me-1`} aria-hidden="true" />
                            {managing ? t('users.servicesDone') : t('users.manageServices')}
                        </button>
                    )
                }
            />

            {services.length === 0 ? (
                <EmptyCard compact icon="bi-journal-bookmark" message={t('search.noServicesCreateFirst')} />
            ) : rows.length === 0 ? (
                <EmptyCard compact icon="bi-journal-bookmark" message={t('users.noServices')} />
            ) : (
                <div className="ava-card">
                    <ul className="list-group list-group-flush">
                        {rows.map((service) => (
                            <li key={service.id} className="list-group-item d-flex justify-content-between align-items-center p-3 gap-3">
                                <div className="min-w-0 fw-semibold">{service.name}</div>
                                {managing ? (
                                    <div className="d-flex gap-2" role="group" aria-label={t('serviceShow.roleFor', { name: service.name })}>
                                        {ROLES.map((role) => (
                                            <button
                                                key={role}
                                                type="button"
                                                className={`btn btn-sm text-nowrap ${service.role === role ? 'btn-primary' : 'btn-outline-primary'}`}
                                                aria-pressed={service.role === role}
                                                onClick={() => toggleRole(service, role)}
                                            >
                                                {t(`serviceShow.roles.${role}`)}
                                            </button>
                                        ))}
                                    </div>
                                ) : (
                                    service.role && <span className="role-chip">{t(`serviceShow.roles.${service.role}`)}</span>
                                )}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </section>
    )
}
