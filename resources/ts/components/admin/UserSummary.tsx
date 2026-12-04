import { useTranslation } from 'react-i18next'
import RecordCardRow from '@/components/shared/RecordCardRow'
import RoleChip from '@/components/shared/RoleChip'
import StatusBadge from '@/components/shared/StatusBadge'
import type { User } from '@/types'

type SummaryUser = Pick<User, 'membership_code' | 'stage' | 'role' | 'is_active'>

/** Membership, stage, role and status table cells shared by the admin user lists. */
export function UserSummaryCells({ user }: { user: SummaryUser }) {
    return (
        <>
            <td>
                <span className="code-chip text-uppercase">{user.membership_code}</span>
            </td>
            <td>{user.stage.name}</td>
            <td>
                <RoleChip role={user.role} />
            </td>
            <td>
                <StatusBadge status={user.is_active ? 'active' : 'revoked'} />
            </td>
        </>
    )
}

/** The same four fields as label/value rows in a mobile user card. */
export function UserSummaryRows({ user }: { user: SummaryUser }) {
    const { t } = useTranslation('admin')

    return (
        <>
            <RecordCardRow label={t('table.membership')}>
                <span className="code-chip text-uppercase">{user.membership_code}</span>
            </RecordCardRow>
            <RecordCardRow label={t('table.stage')}>
                <span>{user.stage.name}</span>
            </RecordCardRow>
            <RecordCardRow label={t('table.role')}>
                <RoleChip role={user.role} />
            </RecordCardRow>
            <RecordCardRow label={t('table.status')}>
                <StatusBadge status={user.is_active ? 'active' : 'revoked'} />
            </RecordCardRow>
        </>
    )
}
