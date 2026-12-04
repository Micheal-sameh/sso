import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { assignableUsers } from '@/lib/familyCode'
import type { FamilyMemberOption } from '@/types'

interface FamilyMemberPickerProps {
    users: FamilyMemberOption[]
    familyBase: string | undefined
    onPick: (userId: number) => void
}

/** Search-and-pick list of users who can join the family. Mounted fresh each time it opens, so the search starts empty. */
export default function FamilyMemberPicker({ users, familyBase, onPick }: FamilyMemberPickerProps) {
    const { t } = useTranslation(['admin', 'common'])
    const [search, setSearch] = useState('')
    const filteredUsers = assignableUsers(users, familyBase, search)

    return (
        <div className="mt-2">
            {familyBase !== undefined && (
                <p className="text-ava-muted text-tiny mb-2">{t('familyShow.restrictedToCode', { base: familyBase })}</p>
            )}
            <input
                type="text"
                className="form-control mb-2"
                placeholder={t('familyShow.searchPlaceholder')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
            />
            <div className="permission-list scroll-picker">
                <div className="list-group">
                    {filteredUsers.map((u) => (
                        <button
                            key={u.id}
                            type="button"
                            className="list-group-item list-group-item-action d-flex justify-content-between align-items-center"
                            onClick={() => onPick(u.id)}
                        >
                            {u.name}
                            <span className="text-ava-muted text-tiny ms-1">{u.email}</span>
                        </button>
                    ))}
                </div>
                {filteredUsers.length === 0 && (
                    <p className="text-ava-muted text-tiny mb-0 p-2">{t('search.noUsersMatch')}</p>
                )}
            </div>
        </div>
    )
}
