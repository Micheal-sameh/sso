import { router, usePage } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import AdminLayout from '@/components/layouts/AdminLayout'
import UserAccountInfo from '@/components/admin/UserAccountInfo'
import UserAdminActions from '@/components/admin/UserAdminActions'
import { MembershipPanel, TokensPanel, toggleMembership } from '@/components/admin/UserAppAccess'
import UserFamilyPanel from '@/components/admin/UserFamilyPanel'
import UserProfileCard from '@/components/admin/UserProfileCard'
import { useConfirm } from '@/components/shared/ConfirmDialog'
import { isBirthdayToday } from '@/lib/date'
import type { SharedProps, SpecificClientAccess, Token, User, UserGroupOption } from '@/types'

interface ShowProps {
    viewedUser: User
    tokens: Token[]
    specificClients: SpecificClientAccess[]
    groups: UserGroupOption[]
}

export default function Show({ viewedUser, tokens, specificClients, groups }: ShowProps) {
    const { t } = useTranslation(['admin', 'common'])
    const { csrf_token } = usePage<SharedProps>().props
    const confirm = useConfirm()
    const isBirthday = isBirthdayToday(viewedUser.date_of_birth)
    const activeToggleLabel = viewedUser.is_active ? t('actions.deactivate') : t('actions.activate')

    const fetchLink = async (endpoint: string): Promise<string | null> => {
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'X-CSRF-TOKEN': csrf_token, Accept: 'application/json' },
        })

        if (!response.ok) {
            return null
        }

        const data = (await response.json()) as { link: string }

        return data.link
    }

    const toggleActive = async () => {
        const message = viewedUser.is_active
            ? t('users.confirmDeactivateUser', { name: viewedUser.name })
            : t('users.confirmActivateUser', { name: viewedUser.name })

        if (await confirm(message, { confirmLabel: activeToggleLabel })) {
            router.patch(`/admin/users/${viewedUser.id}/toggle`, {}, { preserveScroll: true })
        }
    }

    return (
        <AdminLayout
            title={t('users.showTitle')}
            action={
                <div className="d-flex gap-2">
                    <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => router.visit(`/admin/users/${viewedUser.id}/edit`)}
                    >
                        <i className="bi bi-pencil me-1" />
                        {t('common:actions.edit')}
                    </button>
                    <button
                        type="button"
                        className="btn btn-outline-primary btn-sm"
                        onClick={toggleActive}
                    >
                        <i className={`bi ${viewedUser.is_active ? 'bi-slash-circle' : 'bi-check-circle'} me-1`} />
                        {activeToggleLabel}
                    </button>
                    <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => router.visit('/admin/users')}>
                        <i className="bi bi-arrow-left me-1" />
                        {t('users.backToUsers')}
                    </button>
                </div>
            }
        >
            {isBirthday && (
                <div className="ava-card mb-4 p-3 d-flex align-items-center gap-2">
                    <i className="bi bi-balloon-heart-fill text-ava-primary fs-4" />
                    <span className="fw-semibold">{t('users.happyBirthday', { name: viewedUser.name })}</span>
                </div>
            )}

            <UserProfileCard user={viewedUser} />

            <h5 className="mb-3">{t('users.accountInformation')}</h5>
            <UserAccountInfo user={viewedUser} />

            <h5 className="mb-3">{t('users.adminActions')}</h5>
            <UserAdminActions user={viewedUser} fetchLink={fetchLink} />

            <div className="row g-4">
                <TokensPanel user={viewedUser} tokens={tokens} />

                <MembershipPanel
                    title={t('users.specificUserAppAccess')}
                    emptyIcon="bi-shield-lock"
                    emptyMessage={t('users.noSpecificClients')}
                    rows={specificClients.map((client) => ({ id: client.id, name: client.app_name, active: client.has_access }))}
                    removeLabel={t('users.revokeAccess')}
                    addLabel={t('users.grantAccess')}
                    onToggle={(row) => toggleMembership(`/admin/users/${viewedUser.id}/client-access/${row.id}`, row.active)}
                />

                <MembershipPanel
                    title={t('users.info.groups')}
                    emptyIcon="bi-collection"
                    emptyMessage={t('search.noGroupsCreateFirst')}
                    rows={groups.map((group) => ({ id: group.id, name: group.name, active: group.is_member }))}
                    removeLabel={t('actions.remove')}
                    addLabel={t('actions.add')}
                    onToggle={(row) => toggleMembership(`/admin/users/${viewedUser.id}/groups/${row.id}`, row.active)}
                />
            </div>

            <UserFamilyPanel user={viewedUser} />
        </AdminLayout>
    )
}
