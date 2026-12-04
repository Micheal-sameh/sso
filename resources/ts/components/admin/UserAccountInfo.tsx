import type { ReactNode } from 'react'
import { router } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import { useConfirm } from '@/components/shared/ConfirmDialog'
import type { User } from '@/types'

/** The admin user page's account information grid. */
export default function UserAccountInfo({ user }: { user: User }) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <div className="ava-card mb-4">
            <div className="row g-0">
                <InfoCell label={t('users.info.membershipCode')} borders="border-end border-bottom" valueClassName="fw-semibold text-uppercase">
                    {user.membership_code}
                </InfoCell>
                <InfoCell label={t('users.info.stage')} borders="border-end border-bottom">
                    {user.stage.name} <span className="text-ava-muted">({user.stage.code})</span>
                </InfoCell>
                <InfoCell label={t('users.info.emailVerified')} borders="border-end border-bottom">
                    <EmailVerification user={user} />
                </InfoCell>
                <InfoCell label={t('users.info.adminAccess')} borders="border-bottom">
                    {user.is_admin ? (
                        <IconLabel tone="text-success" icon="bi-shield-check" label={t('users.granted')} />
                    ) : (
                        <IconLabel tone="text-ava-muted" icon="bi-shield-slash" label={t('users.none')} />
                    )}
                </InfoCell>
                <InfoCell label={t('users.info.accountCreated')} borders="border-end">
                    {user.created_at ?? '—'}
                </InfoCell>
                <InfoCell label={t('users.info.lastUpdated')} borders="border-end">
                    {user.updated_at ?? '—'}
                </InfoCell>
                <InfoCell label={t('users.info.groups')} borders="border-end">
                    {user.groups.length > 0 ? user.groups.length : t('users.none')}
                </InfoCell>
                <InfoCell label={t('users.info.family')} valueClassName={null}>
                    {user.family ? (
                        <a href={`/admin/families/${user.family.id}`} className="fw-semibold">
                            {t('families.manageMembers')}
                        </a>
                    ) : (
                        <span className="text-ava-muted">{t('users.info.noFamily')}</span>
                    )}
                </InfoCell>
            </div>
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
                <button type="button" className="btn btn-link btn-sm p-0 ms-2 align-baseline" onClick={sendVerificationEmail}>
                    <i className="bi bi-envelope-check me-1" />
                    {t('users.sendVerificationEmail')}
                </button>
            )}
        </>
    )
}

interface InfoCellProps {
    label: string
    /** Border classes that draw the grid lines around this cell. */
    borders?: string
    /** Class for the value wrapper; null renders the value without one. */
    valueClassName?: string | null
    children: ReactNode
}

/** One labelled cell of the account information grid. */
function InfoCell({ label, borders = '', valueClassName = 'fw-semibold', children }: InfoCellProps) {
    return (
        <div className={`col-sm-6 col-lg-3 p-3 ${borders}`.trim()}>
            <div className="text-ava-muted text-tiny mb-1">{label}</div>
            {valueClassName === null ? children : <div className={valueClassName}>{children}</div>}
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
