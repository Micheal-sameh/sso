import { useTranslation } from 'react-i18next'
import type { Stage } from '@/types'

const ROLES = ['superadmin', 'admin', 'secretary', 'user'] as const

interface UserListFiltersProps {
    search: string
    role: string
    stageId: string
    stages: Stage[]
    onSearchChange: (value: string) => void
    onRoleChange: (value: string) => void
    onStageChange: (value: string) => void
}

export default function UserListFilters({
    search,
    role,
    stageId,
    stages,
    onSearchChange,
    onRoleChange,
    onStageChange,
}: UserListFiltersProps) {
    const { t } = useTranslation('admin')

    return (
        <div className="d-flex flex-column flex-sm-row gap-2 mb-3">
            <input
                className="form-control"
                placeholder={t('search.byNameEmailMembership')}
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
            />
            <select className="form-select max-w-200-sm" value={role} onChange={(e) => onRoleChange(e.target.value)}>
                <option value="">{t('users.allRoles')}</option>
                {ROLES.map((r) => (
                    <option key={r} value={r}>
                        {t(`roles.${r}`)}
                    </option>
                ))}
            </select>
            <select className="form-select max-w-200-sm" value={stageId} onChange={(e) => onStageChange(e.target.value)}>
                <option value="">{t('users.allStages')}</option>
                {stages.map((stage) => (
                    <option key={stage.id} value={stage.id}>
                        {stage.name}
                    </option>
                ))}
            </select>
        </div>
    )
}
