import { router } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import { MembershipPanel, TokensPanel, toggleMembership } from '@/components/admin/UserAppAccess'
import type { SpecificClientAccess, Token, User, UserGroupOption } from '@/types'

interface UserShowHeaderActionsProps {
    user: User
    activeToggleLabel: string
    onToggleActive: () => void
}

/** Edit, activate/deactivate and back-to-users buttons in the page header. */
export function UserShowHeaderActions({ user, activeToggleLabel, onToggleActive }: UserShowHeaderActionsProps) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <div className="d-flex gap-2">
            <button type="button" className="btn btn-primary btn-sm" onClick={() => router.visit(`/admin/users/${user.id}/edit`)}>
                <i className="bi bi-pencil me-1" />
                {t('common:actions.edit')}
            </button>
            <button type="button" className="btn btn-outline-primary btn-sm" onClick={onToggleActive}>
                <i className={`bi ${user.is_active ? 'bi-slash-circle' : 'bi-check-circle'} me-1`} />
                {activeToggleLabel}
            </button>
            <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => router.visit('/admin/users')}>
                <i className="bi bi-arrow-left me-1" />
                {t('users.backToUsers')}
            </button>
        </div>
    )
}

/** A happy-birthday banner for the user. */
export function BirthdayBanner({ name }: { name: string }) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <div className="ava-card mb-4 p-3 d-flex align-items-center gap-2">
            <i className="bi bi-balloon-heart-fill text-ava-primary fs-4" />
            <span className="fw-semibold">{t('users.happyBirthday', { name })}</span>
        </div>
    )
}

interface UserAccessPanelsProps {
    user: User
    tokens: Token[]
    specificClients: SpecificClientAccess[]
    groups: UserGroupOption[]
}

/** The user's tokens, specific-app access and group memberships. */
export function UserAccessPanels({ user, tokens, specificClients, groups }: UserAccessPanelsProps) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <div className="row g-4">
            <TokensPanel user={user} tokens={tokens} />

            <MembershipPanel
                title={t('users.specificUserAppAccess')}
                emptyIcon="bi-shield-lock"
                emptyMessage={t('users.noSpecificClients')}
                rows={specificClients.map((client) => ({ id: client.id, name: client.app_name, active: client.has_access }))}
                removeLabel={t('users.revokeAccess')}
                addLabel={t('users.grantAccess')}
                onToggle={(row) => toggleMembership(`/admin/users/${user.id}/client-access/${row.id}`, row.active)}
            />

            <MembershipPanel
                title={t('users.info.groups')}
                emptyIcon="bi-collection"
                emptyMessage={t('search.noGroupsCreateFirst')}
                rows={groups.map((group) => ({ id: group.id, name: group.name, active: group.is_member }))}
                removeLabel={t('actions.remove')}
                addLabel={t('actions.add')}
                onToggle={(row) => toggleMembership(`/admin/users/${user.id}/groups/${row.id}`, row.active)}
            />
        </div>
    )
}
