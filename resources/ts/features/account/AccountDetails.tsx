import { useTranslation } from 'react-i18next'
import { calculateAge, formatDateDMY } from '@/lib/date'
import type { User } from '@/types'

interface DetailRow {
    icon: string
    label: string
    value: string
    /** Unset values are shown muted. */
    muted?: boolean
}

/** The profile facts, in two groups: who the person is, and the state of the account. */
function useDetailGroups(user: User): { id: string; title: string; rows: DetailRow[] }[] {
    const { t } = useTranslation('account')
    const notSet = t('profile.notSet')
    const unknown = t('profile.unknown')
    const age = calculateAge(user.date_of_birth)
    const ageRows = age !== null ? [{ icon: 'bi-hourglass-split', label: t('profile.age'), value: t('profile.ageYears', { count: age }) }] : []
    // The server may send an ISO date or an already formatted one ("04 Sep 2026, 15:47"); only reformat the first.
    const verifiedAt = user.email_verified_at
    const emailVerified = verifiedAt
        ? (/^\d{4}-\d{2}-\d{2}/.test(verifiedAt) ? formatDateDMY(verifiedAt.slice(0, 10)) : verifiedAt) ?? t('profile.verified')
        : t('profile.notVerified')
    const optional = (icon: string, label: string, value: string | null | undefined): DetailRow => ({ icon, label, value: value || notSet, muted: !value })

    return [
        {
            id: 'personal',
            title: t('profile.personal'),
            rows: [
                optional('bi-telephone', t('profile.phone'), user.phone),
                optional('bi-envelope', t('profile.email'), user.email),
                optional('bi-cake2', t('profile.dateOfBirth'), formatDateDMY(user.date_of_birth)),
                ...ageRows,
                { icon: 'bi-signpost-split', label: t('profile.stage'), value: user.stage.name },
                {
                    icon: 'bi-collection',
                    label: t('profile.groups'),
                    value: user.groups.length > 0 ? user.groups.map((g) => g.name).join(', ') : t('profile.none'),
                    muted: user.groups.length === 0,
                },
            ],
        },
        {
            id: 'account',
            title: t('profile.accountSection'),
            rows: [
                { icon: 'bi-patch-check', label: t('profile.emailVerified'), value: emailVerified, muted: !verifiedAt },
                { icon: 'bi-shield-lock', label: t('profile.twoFactorAuthentication'), value: user.mfa_enabled ? t('profile.enabled') : t('profile.disabled'), muted: !user.mfa_enabled },
                { icon: 'bi-calendar-plus', label: t('profile.accountCreated'), value: user.created_at ?? unknown },
                { icon: 'bi-clock-history', label: t('profile.lastUpdated'), value: user.updated_at ?? unknown },
            ],
        },
    ]
}

/** The account details: a card per group, each fact with an icon tile. */
export default function AccountDetails({ user }: { user: User }) {
    const groups = useDetailGroups(user)

    return (
        <div className="d-flex flex-column gap-4">
            {groups.map((group) => (
                <section key={group.id} aria-labelledby={`details-${group.id}`}>
                    <h2 id={`details-${group.id}`} className="section-head-title mb-3">
                        {group.title}
                    </h2>
                    <div className="ava-card info-card">
                        <dl className="info-grid info-grid-2">
                            {group.rows.map((row) => (
                                <div key={row.label} className="info-item">
                                    <i className={`bi ${row.icon} info-icon`} aria-hidden="true" />
                                    <div className="min-w-0">
                                        <dt>{row.label}</dt>
                                        <dd className={row.muted ? 'text-ava-muted fw-normal' : undefined}>{row.value}</dd>
                                    </div>
                                </div>
                            ))}
                        </dl>
                    </div>
                </section>
            ))}
        </div>
    )
}
