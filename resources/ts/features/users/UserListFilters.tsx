import { useTranslation } from 'react-i18next'
import SegmentedField from '@/shared/ui/SegmentedField'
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
    onClear: () => void
}

export default function UserListFilters({ values, stages, onChange, onClear }: UserListFiltersProps) {
    const { t } = useTranslation('admin')
    const hasFilters = Object.values(values).some((value) => value !== '')

    return (
        <div className="mb-3">
            <SegmentedField
                className="role-tabs mb-2"
                legend={<span className="visually-hidden">{t('table.role')}</span>}
                options={[{ value: '', label: t('users.allRoles') }, ...ROLES.map((role) => ({ value: role, label: t(`roles.${role}`) }))]}
                value={values.role}
                onChange={(value) => onChange('role', value)}
            />
            <div className="d-flex flex-column flex-sm-row gap-2">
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
                <select
                    className="form-select max-w-200-sm"
                    aria-label={t('table.stage')}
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
                {hasFilters && (
                    <button type="button" className="btn btn-outline-primary text-nowrap" onClick={onClear}>
                        <i className="bi bi-x-lg me-1" aria-hidden="true" />
                        {t('users.clearFilters')}
                    </button>
                )}
            </div>
        </div>
    )
}
