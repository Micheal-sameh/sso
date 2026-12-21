import { useState } from 'react'
import { router } from '@inertiajs/react'
import type { Service, ServiceMemberOption, ServiceRole } from '@/types'

/** The filter values on the service page; an empty string means "any". */
export interface ServiceFilterValues {
    stage_id: string
    group_id: string
    /** A role, or `none` for users who are not in this service. */
    role: '' | ServiceRole | 'none'
}

const NO_FILTERS: ServiceFilterValues = { stage_id: '', group_id: '', role: '' }

/** The service page's member search, filters and servant / student toggles. */
export function useServiceMembers(service: Service, users: ServiceMemberOption[]) {
    const [search, setSearch] = useState('')
    const [filters, setFilters] = useState<ServiceFilterValues>(NO_FILTERS)

    /** Picking the role a user already has takes them out of the service; picking the other one switches them. */
    const toggleRole = (user: ServiceMemberOption, role: ServiceRole) => {
        const url = `/admin/users/${user.id}/services/${service.id}`

        if (user.role === role) {
            router.delete(url, { preserveScroll: true })
        } else {
            router.put(url, { role }, { preserveScroll: true })
        }
    }

    const setFilter = <K extends keyof ServiceFilterValues>(key: K, value: ServiceFilterValues[K]) =>
        setFilters((current) => ({ ...current, [key]: value }))

    const query = search.toLowerCase()
    const filteredUsers = users.filter(
        (u) =>
            (u.name.toLowerCase().includes(query) ||
                (u.email ?? '').toLowerCase().includes(query) ||
                u.membership_code.toLowerCase().includes(query)) &&
            (filters.stage_id === '' || String(u.stage_id) === filters.stage_id) &&
            (filters.group_id === '' || u.group_ids.includes(Number(filters.group_id))) &&
            (filters.role === '' || (filters.role === 'none' ? u.role === null : u.role === filters.role)),
    )

    const isFiltered = search !== '' || filters.stage_id !== '' || filters.group_id !== '' || filters.role !== ''
    const clearFilters = () => {
        setSearch('')
        setFilters(NO_FILTERS)
    }

    return { search, setSearch, filters, setFilter, filteredUsers, isFiltered, clearFilters, toggleRole }
}
