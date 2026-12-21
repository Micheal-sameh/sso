import { useState } from 'react'
import type { ReactNode } from 'react'
import { router } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import { useConfirm } from '@/shared/ui/ConfirmDialog'
import StatusBadge from '@/shared/ui/StatusBadge'
import { useCopyToClipboard } from '@/lib/useCopyToClipboard'
import { whatsAppUrl } from '@/lib/whatsapp'
import type { User } from '@/types'

/** Asks the server for a one-off link; null when the request failed. */
export type LinkFetcher = (endpoint: string) => Promise<string | null>

interface UserAdminActionsProps {
    user: User
    fetchLink: LinkFetcher
}

/** The admin user page's list of account actions (data update, password, MFA, lock, avatar). */
export default function UserAdminActions({ user, fetchLink }: UserAdminActionsProps) {
    const { t } = useTranslation(['admin', 'common'])
    const confirm = useConfirm()

    /** Asks for confirmation, then posts to the user's admin endpoint. */
    const confirmThenPost = async (message: string, confirmLabel: string, path: string) => {
        if (await confirm(message, { confirmLabel })) {
            router.post(`/admin/users/${user.id}/${path}`, {}, { preserveScroll: true })
        }
    }

    const unlockLogin = () => confirmThenPost(t('users.confirmUnlockLogin', { name: user.name }), t('users.unlockLogin'), 'unlock-login')
    const resetMfa = () => confirmThenPost(t('users.confirmResetMfa', { name: user.name }), t('users.resetMfa'), 'mfa/reset')

    return (
        <div className="ava-card">
            <ul className="list-group list-group-flush action-list">
                <DataUpdateAction user={user} />
                <ActionRow icon="bi-key" title={t('users.passwordReset')} help={t('users.passwordResetHelp')}>
                    <ShareLinkButtons
                        user={user}
                        endpoint={`/admin/users/${user.id}/reset-link`}
                        whatsAppMessageKey="users.resetLinkWhatsAppMessage"
                        fetchLink={fetchLink}
                    />
                </ActionRow>
                <ActionRow
                    icon="bi-shield-lock"
                    title={t('users.twoFactorAuth')}
                    badge={<StatusBadge status={user.mfa_enabled ? 'enabled' : 'disabled'} />}
                    help={<MfaHelp user={user} />}
                >
                    <MfaMethodSelect user={user} />
                    <button type="button" className="btn btn-outline-danger btn-sm text-nowrap" disabled={!user.mfa_enabled || user.mfa_method_active === 'email'} onClick={resetMfa}>
                        <i className="bi bi-shield-x me-1" />
                        {t('users.resetMfa')}
                    </button>
                </ActionRow>
                <ActionRow icon="bi-unlock" title={t('users.unlockLogin')} help={t('users.unlockLoginHelp')}>
                    <button type="button" className="btn btn-outline-primary btn-sm text-nowrap" onClick={unlockLogin}>
                        <i className="bi bi-unlock me-1" />
                        {t('users.unlockLogin')}
                    </button>
                </ActionRow>
                <ActionRow icon="bi-image" title={t('users.profilePicture')} help={t('users.profilePictureHelp')}>
                    <ShareLinkButtons
                        user={user}
                        endpoint={`/admin/users/${user.id}/avatar-upload-link`}
                        whatsAppMessageKey="users.avatarLinkWhatsAppMessage"
                        fetchLink={fetchLink}
                    />
                </ActionRow>
            </ul>
        </div>
    )
}

/** Turns the "must update their data before signing in" requirement on or off. */
function DataUpdateAction({ user }: { user: User }) {
    const { t } = useTranslation(['admin', 'common'])
    const confirm = useConfirm()
    const required = user.requires_data_update
    const toggleLabel = required ? t('users.clearRequirement') : t('users.requireUpdate')

    const toggleRequiresDataUpdate = async () => {
        const message = required
            ? t('users.confirmClearDataUpdate', { name: user.name })
            : t('users.confirmRequireDataUpdate', { name: user.name })

        if (await confirm(message, { confirmLabel: toggleLabel })) {
            router.patch(`/admin/users/${user.id}/toggle-requires-data-update`, {}, { preserveScroll: true })
        }
    }

    return (
        <ActionRow
            icon="bi-person-gear"
            title={t('users.dataUpdateRequirement')}
            badge={required && <StatusBadge status="warning" />}
            help={required ? t('users.dataUpdateBlocked') : t('users.dataUpdateHelp')}
        >
            <button
                type="button"
                className={`btn btn-sm text-nowrap ${required ? 'btn-outline-primary' : 'btn-outline-danger'}`}
                onClick={toggleRequiresDataUpdate}
            >
                <i className={`bi ${required ? 'bi-check-circle' : 'bi-exclamation-triangle'} me-1`} />
                {toggleLabel}
            </button>
        </ActionRow>
    )
}

/** The admin's choice of second factor for this user. Email needs a verified address. */
function MfaMethodSelect({ user }: { user: User }) {
    const { t } = useTranslation(['admin', 'common'])
    const canUseEmail = Boolean(user.email) && Boolean(user.email_verified_at)

    const change = (value: string) =>
        router.put(`/admin/users/${user.id}/mfa/method`, { method: value || null }, { preserveScroll: true })

    return (
        <select
            className="form-select form-select-sm w-auto"
            aria-label={t('users.mfaMethod')}
            value={user.mfa_method ?? ''}
            onChange={(e) => change(e.target.value)}
        >
            <option value="">{t('users.mfaMethodDefault')}</option>
            <option value="authenticator">{t('users.mfaMethodAuthenticator')}</option>
            <option value="email" disabled={!canUseEmail}>
                {canUseEmail ? t('users.mfaMethodEmail') : t('users.mfaMethodEmailUnverified')}
            </option>
        </select>
    )
}

function MfaHelp({ user }: { user: User }) {
    const { t } = useTranslation(['admin', 'common'])

    if (user.mfa_method_active === 'email') {
        return t('users.mfaByEmailHelp')
    }

    if (user.mfa_method === 'email') {
        return t('users.mfaEmailFallbackHelp')
    }

    if (!user.mfa_enabled) {
        return t('users.mfaNotEnrolled')
    }

    const remaining = user.mfa_recovery_codes_remaining ?? 0

    return (
        <>
            <div>{t('users.mfaEnrolledOn', { date: user.mfa_enabled_at })}</div>
            <div className={remaining <= 2 ? 'text-danger fw-semibold' : undefined}>
                {t('users.mfaRecoveryCodesRemaining', { remaining, total: user.mfa_recovery_codes_total })}
            </div>
            <div>{t('users.mfaResetHelp')}</div>
        </>
    )
}

interface ActionRowProps {
    icon: string
    title: string
    /** Shown next to the title. */
    badge?: ReactNode
    help: ReactNode
    /** The action buttons. */
    children: ReactNode
}

/** One row of the actions list: icon tile, title with help text, and its buttons. */
function ActionRow({ icon, title, badge, help, children }: ActionRowProps) {
    return (
        <li className="list-group-item action-row">
            <div className="icon-tile flex-shrink-0">
                <i className={`bi ${icon}`} />
            </div>
            <div className="min-w-0">
                {badge === undefined ? (
                    <div className="fw-semibold">{title}</div>
                ) : (
                    <div className="fw-semibold d-flex align-items-center gap-2">
                        {title}
                        {badge}
                    </div>
                )}
                <div className="text-ava-muted text-tiny">{help}</div>
            </div>
            <div className="action-row-buttons">{children}</div>
        </li>
    )
}

interface ShareLinkButtonsProps {
    user: User
    endpoint: string
    whatsAppMessageKey: string
    fetchLink: LinkFetcher
}

/** Copy-link and send-via-WhatsApp buttons for a one-off link made by `endpoint`. */
function ShareLinkButtons({ user, endpoint, whatsAppMessageKey, fetchLink }: ShareLinkButtonsProps) {
    const { t } = useTranslation(['admin', 'common'])
    const [busy, setBusy] = useState(false)
    const clipboard = useCopyToClipboard()
    const copied = clipboard.isCopied()

    const requestLink = async () => {
        setBusy(true)
        const link = await fetchLink(endpoint)
        setBusy(false)

        return link
    }

    const copyLink = async () => {
        const link = await requestLink()

        if (!link) {
            return
        }

        await clipboard.copy(link)
    }

    const sendViaWhatsApp = async () => {
        if (!user.phone) {
            return
        }

        const link = await requestLink()

        if (!link) {
            return
        }

        const message = t(whatsAppMessageKey, { name: user.name, link })
        window.open(whatsAppUrl(user.phone, message), '_blank', 'noopener,noreferrer')
    }

    return (
        <>
            <button type="button" className="btn btn-outline-primary btn-sm text-nowrap" disabled={busy} onClick={copyLink}>
                <i className="bi bi-link-45deg me-1" />
                {copied ? t('actions.copied') : t('actions.copyLink')}
            </button>
            {user.phone && (
                <button type="button" className="btn btn-success btn-sm text-nowrap" disabled={busy} onClick={sendViaWhatsApp}>
                    <i className="bi bi-whatsapp me-1" />
                    {t('actions.whatsapp')}
                </button>
            )}
        </>
    )
}
