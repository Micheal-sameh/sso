import { useTranslation } from 'react-i18next'
import type { Stage } from '@/types'

const ROLES = ['superadmin', 'admin', 'secretary', 'user'] as const

/** The user list's filter values, keyed by their query-string names. */
export interface UserFilterValues {
    search: string
    role: string
    stage_id: string
}

interface UserListFiltersProps {
    values: UserFilterValues
    stages: Stage[]
    onChange: (key: keyof UserFilterValues, value: string) => void
}

export default function UserListFilters({ values, stages, onChange }: UserListFiltersProps) {
    const { t } = useTranslation('admin')

    return (
        <div className="d-flex flex-column flex-sm-row gap-2 mb-3">
            <div className="search-field flex-grow-1">
                <i className="bi bi-search" aria-hidden="true" />
                <input
                    type="search"
                    className="form-control"
                    placeholder={t('search.byNameEmailMembership')}
                    value={values.search}
                    onChange={(e) => onChange('search', e.target.value)}
                />
            </div>
            <select className="form-select max-w-200-sm" value={values.role} onChange={(e) => onChange('role', e.target.value)}>
                <option value="">{t('users.allRoles')}</option>
                {ROLES.map((r) => (
                    <option key={r} value={r}>
                        {t(`roles.${r}`)}
                    </option>
                ))}
            </select>
            <select
                className="form-select max-w-200-sm"
                value={values.stage_id}
                onChange={(e) => onChange('stage_id', e.target.value)}
            >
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
