import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import AvatarInitials from '@/shared/ui/AvatarInitials'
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
            <div className="search-field mb-2">
                <i className="bi bi-search" aria-hidden="true" />
                <input
                    type="search"
                    className="form-control"
                    placeholder={t('familyShow.searchPlaceholder')}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>
            <div className="permission-list scroll-picker picker-list">
                <div className="list-group">
                    {filteredUsers.map((u) => (
                        <button
                            key={u.id}
                            type="button"
                            className="list-group-item list-group-item-action list-row"
                            onClick={() => onPick(u.id)}
                        >
                            <AvatarInitials name={u.name} size={32} />
                            <span className="min-w-0 flex-grow-1 text-start">
                                <span className="d-block fw-semibold text-truncate">{u.name}</span>
                                {u.email && <span className="d-block text-ava-muted text-tiny text-truncate">{u.email}</span>}
                            </span>
                            <i className="bi bi-plus-lg text-ava-muted" aria-hidden="true" />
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
