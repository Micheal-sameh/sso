import type { Family, FamilyMemberOption } from '@/types'

export type FamilyRole = 'father' | 'mother' | 'child'

const ROLE_BY_NUMBER: Record<number, FamilyRole> = { 1: 'father', 2: 'mother' }

/**
 * Membership codes follow "{familyBase}NR{n}" (e.g. "e1c1f1nr1"), where every
 * member of the same family shares the same base and n identifies the role:
 * 1 = father, 2 = mother, 3+ = children.
 */
export function parseFamilyCode(membershipCode: string): { base: string; role: FamilyRole } | null {
    const match = membershipCode.toLowerCase().match(/^(.+f\d+)nr(\d+)$/)

    if (!match) {
        return null
    }

    return { base: match[1], role: ROLE_BY_NUMBER[Number(match[2])] ?? 'child' }
}

function familyMembers(family: Family) {
    return [family.father, family.mother, ...(family.children ?? [])]
}

export function familyMemberCount(family: Family): number {
    return familyMembers(family).filter(Boolean).length
}

/** The code base shared by the family's current members, if any member has a parseable code. */
export function familyCodeBase(family: Family): string | undefined {
    return familyMembers(family)
        .map((member) => member && parseFamilyCode(member.membership_code)?.base)
        .find((base): base is string => base !== undefined && base !== null)
}

function matchesSearch(user: FamilyMemberOption, search: string): boolean {
    const needle = search.toLowerCase()

    return [user.name, user.email ?? '', user.membership_code].some((field) => field.toLowerCase().includes(needle))
}

/** Users who can be added: not in any family, sharing the family's code base, and matching the search. */
export function assignableUsers(users: FamilyMemberOption[], familyBase: string | undefined, search: string) {
    return users
        .filter((u) => u.current_family_name === null)
        .filter((u) => familyBase === undefined || parseFamilyCode(u.membership_code)?.base === familyBase)
        .filter((u) => matchesSearch(u, search))
}
