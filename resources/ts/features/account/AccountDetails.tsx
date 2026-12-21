import { useTranslation } from 'react-i18next'
import { calculateAge, formatDateDMY } from '@/lib/date'
import type { User } from '@/types'

interface DetailRow {
    icon: string
    label: string
    value: string
    mono?: boolean
}

/** The profile facts shown on the account page, in display order. */
function useDetailRows(user: User): DetailRow[] {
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

    return [
        { icon: 'bi-credit-card-2-front', label: t('profile.membershipCode'), value: user.membership_code, mono: true },
        { icon: 'bi-telephone', label: t('profile.phone'), value: user.phone ?? notSet },
        { icon: 'bi-envelope', label: t('profile.email'), value: user.email ?? notSet },
        { icon: 'bi-cake2', label: t('profile.dateOfBirth'), value: formatDateDMY(user.date_of_birth) ?? notSet },
        ...ageRows,
        { icon: 'bi-signpost-split', label: t('profile.stage'), value: user.stage.name },
        {
            icon: 'bi-collection',
            label: t('profile.groups'),
            value: user.groups.length > 0 ? user.groups.map((g) => g.name).join(', ') : t('profile.none'),
        },
        { icon: 'bi-patch-check', label: t('profile.emailVerified'), value: emailVerified },
        {
            icon: 'bi-shield-lock',
            label: t('profile.twoFactorAuthentication'),
            value: user.mfa_enabled ? t('profile.enabled') : t('profile.disabled'),
        },
        { icon: 'bi-calendar-plus', label: t('profile.accountCreated'), value: user.created_at ?? unknown },
        { icon: 'bi-clock-history', label: t('profile.lastUpdated'), value: user.updated_at ?? unknown },
    ]
}

/** The account details card: the profile facts split over two columns. */
export default function AccountDetails({ user }: { user: User }) {
    const detailRows = useDetailRows(user)
    const midpoint = Math.ceil(detailRows.length / 2)

    return (
        <div className="ava-card h-100">
            <div className="row g-0">
                <div className="col-md-6 border-end">
                    <ul className="list-group list-group-flush">{detailRows.slice(0, midpoint).map(renderDetailRow)}</ul>
                </div>
                <div className="col-md-6">
                    <ul className="list-group list-group-flush">{detailRows.slice(midpoint).map(renderDetailRow)}</ul>
                </div>
            </div>
        </div>
    )
}

function renderDetailRow(row: DetailRow) {
    return (
        <li key={row.label} className="list-group-item d-flex align-items-center gap-3 p-3">
            <div className="icon-tile text-ava-primary flex-shrink-0">
                <i className={`bi ${row.icon}`} />
            </div>
            <div className="min-w-0">
                <div className="record-card-label mb-1">{row.label}</div>
                <div className={row.mono ? 'code-chip text-uppercase' : 'fw-semibold text-break'}>{row.value}</div>
            </div>
        </li>
    )
}
