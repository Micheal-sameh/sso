import type { ReactNode } from 'react'
import { router } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import { useConfirm } from '@/shared/ui/ConfirmDialog'
import type { User } from '@/types'

/**
 * The admin user page's account facts. The header card already shows the
 * membership code, stage, role, status and groups, so only what it doesn't is here.
 */
export default function UserAccountInfo({ user }: { user: User }) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <div className="ava-card info-card">
            <dl className="info-grid">
                <InfoItem icon="bi-envelope-check" label={t('users.info.emailVerified')}>
                    <EmailVerification user={user} />
                </InfoItem>
                <InfoItem icon="bi-shield-check" label={t('users.info.adminAccess')}>
                    {user.is_admin ? (
                        <IconLabel tone="text-success" icon="bi-shield-check" label={t('users.granted')} />
                    ) : (
                        <IconLabel tone="text-ava-muted" icon="bi-shield-slash" label={t('users.none')} />
                    )}
                </InfoItem>
                <InfoItem icon="bi-calendar-plus" label={t('users.info.accountCreated')}>{user.created_at ? <bdi>{user.created_at}</bdi> : '—'}</InfoItem>
                <InfoItem icon="bi-clock-history" label={t('users.info.lastUpdated')}>{user.updated_at ? <bdi>{user.updated_at}</bdi> : '—'}</InfoItem>
            </dl>
        </div>
    )
}

/** Verified status, or "not verified" with a button to send the verification email. */
function EmailVerification({ user }: { user: User }) {
    const { t } = useTranslation(['admin', 'common'])
    const confirm = useConfirm()

    if (user.email_verified_at) {
        return <IconLabel tone="text-success" icon="bi-patch-check-fill" label={t('users.verified')} />
    }

    const sendVerificationEmail = async () => {
        if (
            await confirm(t('users.confirmSendVerificationEmail', { name: user.name }), {
                confirmLabel: t('users.sendVerificationEmail'),
            })
        ) {
            router.post(`/admin/users/${user.id}/verification-email`, {}, { preserveScroll: true })
        }
    }

    return (
        <>
            <IconLabel tone="text-danger" icon="bi-exclamation-circle" label={t('users.notVerified')} />
            {user.email && (
                <button type="button" className="btn btn-link btn-sm p-0 mt-1 d-block text-start fw-semibold" onClick={sendVerificationEmail}>
                    <i className="bi bi-envelope-check me-1" />
                    {t('users.sendVerificationEmail')}
                </button>
            )}
        </>
    )
}

/** One labelled fact of the account information grid. */
function InfoItem({ icon, label, children }: { icon: string; label: string; children: ReactNode }) {
    return (
        <div className="info-item">
            <i className={`bi ${icon} info-icon`} aria-hidden="true" />
            <div className="min-w-0">
                <dt>{label}</dt>
                <dd>{children}</dd>
            </div>
        </div>
    )
}

/** A coloured icon followed by a short status word. */
function IconLabel({ tone, icon, label }: { tone: string; icon: string; label: string }) {
    return (
        <span className={tone}>
            <i className={`bi ${icon} me-1`} />
            {label}
        </span>
    )
}
