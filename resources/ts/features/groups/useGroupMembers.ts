import { useState } from 'react'
import { router } from '@inertiajs/react'
import type { Group, GroupMemberOption } from '@/types'

/** The group page's member search and add / remove toggle. */
export function useGroupMembers(group: Group, users: GroupMemberOption[]) {
    const [search, setSearch] = useState('')

    const toggleMembership = (user: GroupMemberOption) => {
        if (user.is_member) {
            router.delete(`/admin/users/${user.id}/groups/${group.id}`, { preserveScroll: true })
        } else {
            router.post(`/admin/users/${user.id}/groups/${group.id}`, {}, { preserveScroll: true })
        }
    }

    const query = search.toLowerCase()
    const filteredUsers = users.filter(
        (u) =>
            u.name.toLowerCase().includes(query) ||
            (u.email ?? '').toLowerCase().includes(query) ||
            u.membership_code.toLowerCase().includes(query),
    )

    const memberCount = users.filter((u) => u.is_member).length

    return { search, setSearch, filteredUsers, memberCount, toggleMembership }
}
