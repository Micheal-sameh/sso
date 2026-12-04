import { router } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import { useConfirm } from '@/components/shared/ConfirmDialog'
import EmptyCard from '@/components/shared/EmptyCard'
import StatusBadge from '@/components/shared/StatusBadge'
import type { Token, User } from '@/types'

interface TokensPanelProps {
    user: User
    tokens: Token[]
}

/** The apps the user is signed in to, each with a force-logout button. */
export function TokensPanel({ user, tokens }: TokensPanelProps) {
    const { t } = useTranslation(['admin', 'common'])
    const confirm = useConfirm()

    const forceLogout = async (token: Token) => {
        if (await confirm(t('users.confirmForceLogout', { name: user.name, client: token.client.name }), { confirmLabel: t('users.logOut') })) {
            router.delete(`/admin/tokens/${token.id}`, { preserveScroll: true })
        }
    }

    const forceLogoutAll = async () => {
        if (tokens.length === 0) {
            return
        }

        if (await confirm(t('users.confirmForceLogoutAll', { name: user.name, count: tokens.length }), { confirmLabel: t('users.logOutAll') })) {
            tokens.forEach((token) => router.delete(`/admin/tokens/${token.id}`, { preserveScroll: true }))
        }
    }

    return (
        <div className="col-lg-6">
            <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="mb-0">{t('users.loggedInApps')}</h5>
                {tokens.length > 0 && (
                    <button type="button" className="btn btn-sm btn-outline-primary" onClick={forceLogoutAll}>
                        <i className="bi bi-box-arrow-right me-1" />
                        {t('users.forceLogoutAll')}
                    </button>
                )}
            </div>

            {tokens.length === 0 ? (
                <EmptyCard icon="bi-plug" message={t('users.notLoggedIntoApps')} padded={false} />
            ) : (
                <div className="ava-card">
                    <ul className="list-group list-group-flush">
                        {tokens.map((token) => (
                            <li key={token.id} className="list-group-item d-flex justify-content-between align-items-center p-3 gap-3">
                                <div className="min-w-0">
                                    <div className="fw-semibold">{token.client.name}</div>
                                    <div className="mb-1">
                                        {token.scopes.map((scope) => (
                                            <span key={scope} className="scope-chip me-1">
                                                {scope}
                                            </span>
                                        ))}
                                    </div>
                                    <div className="text-ava-muted text-tiny">
                                        {t('users.signedInExpires', { created: token.created_at, expires: token.expires_at })}
                                    </div>
                                </div>
                                <button type="button" className="btn btn-outline-primary btn-sm text-nowrap" onClick={() => forceLogout(token)}>
                                    <i className="bi bi-box-arrow-right me-1" />
                                    {t('users.forceLogout')}
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    )
}

export interface MembershipRow {
    id: number | string
    name: string
    /** Whether the user currently has this access or membership. */
    active: boolean
}

interface MembershipPanelProps {
    title: string
    /** What the card shows when there are no rows. */
    empty: { icon: string; message: string }
    rows: MembershipRow[]
    /** Button labels: `remove` for an active row (takes it away), `add` for an inactive one (grants it). */
    labels: { add: string; remove: string }
    onToggle: (row: MembershipRow) => void
}

/** A list of things the user can be given or have taken away, such as app access or groups. */
export function MembershipPanel({ title, empty, rows, labels, onToggle }: MembershipPanelProps) {
    return (
        <div className="col-lg-6">
            <h5 className="mb-3">{title}</h5>

            {rows.length === 0 ? (
                <EmptyCard icon={empty.icon} message={empty.message} />
            ) : (
                <div className="ava-card">
                    <ul className="list-group list-group-flush">
                        {rows.map((row) => (
                            <li key={row.id} className="list-group-item d-flex justify-content-between align-items-center p-3 gap-3">
                                <div className="min-w-0">
                                    <div className="fw-semibold">{row.name}</div>
                                    <StatusBadge status={row.active ? 'active' : 'disabled'} />
                                </div>
                                <button
                                    type="button"
                                    className={`btn btn-sm text-nowrap ${row.active ? 'btn-outline-primary' : 'btn-primary'}`}
                                    onClick={() => onToggle(row)}
                                >
                                    {row.active ? labels.remove : labels.add}
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    )
}

/** Removes the membership at `path` when active, otherwise adds it. */
export function toggleMembership(path: string, active: boolean) {
    if (active) {
        router.delete(path, { preserveScroll: true })
    } else {
        router.post(path, {}, { preserveScroll: true })
    }
}
