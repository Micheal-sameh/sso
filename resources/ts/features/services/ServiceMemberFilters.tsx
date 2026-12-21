import { useTranslation } from 'react-i18next'
import type { ServiceFilterValues } from './useServiceMembers'
import type { Group, Stage } from '@/types'

interface ServiceMemberFiltersProps {
    search: string
    onSearch: (value: string) => void
    filters: ServiceFilterValues
    onFilter: <K extends keyof ServiceFilterValues>(key: K, value: ServiceFilterValues[K]) => void
    stages: Pick<Stage, 'id' | 'name'>[]
    groups: Pick<Group, 'id' | 'name'>[]
    isFiltered: boolean
    onClear: () => void
}

/** Search plus stage, group and service-role filters for the users on a service's page. */
export default function ServiceMemberFilters({
    search,
    onSearch,
    filters,
    onFilter,
    stages,
    groups,
    isFiltered,
    onClear,
}: ServiceMemberFiltersProps) {
    const { t } = useTranslation('admin')

    return (
        <div className="d-flex flex-column flex-lg-row gap-2 mb-3">
            <div className="search-field flex-grow-1">
                <i className="bi bi-search" aria-hidden="true" />
                <input
                    type="search"
                    className="form-control"
                    aria-label={t('serviceShow.searchPlaceholder')}
                    placeholder={t('serviceShow.searchPlaceholder')}
                    value={search}
                    onChange={(e) => onSearch(e.target.value)}
                />
            </div>
            <select
                className="form-select max-w-200-sm"
                aria-label={t('users.allStages')}
                value={filters.stage_id}
                onChange={(e) => onFilter('stage_id', e.target.value)}
            >
                <option value="">{t('users.allStages')}</option>
                {stages.map((stage) => (
                    <option key={stage.id} value={stage.id}>
                        {stage.name}
                    </option>
                ))}
            </select>
            <select
                className="form-select max-w-200-sm"
                aria-label={t('serviceShow.allGroups')}
                value={filters.group_id}
                onChange={(e) => onFilter('group_id', e.target.value)}
            >
                <option value="">{t('serviceShow.allGroups')}</option>
                {groups.map((group) => (
                    <option key={group.id} value={group.id}>
                        {group.name}
                    </option>
                ))}
            </select>
            <select
                className="form-select max-w-200-sm"
                aria-label={t('serviceShow.allRoles')}
                value={filters.role}
                onChange={(e) => onFilter('role', e.target.value as ServiceFilterValues['role'])}
            >
                <option value="">{t('serviceShow.allRoles')}</option>
                <option value="servant">{t('serviceShow.roles.servant')}</option>
                <option value="student">{t('serviceShow.roles.student')}</option>
                <option value="none">{t('serviceShow.notInService')}</option>
            </select>
            {isFiltered && (
                <button type="button" className="btn btn-outline-primary text-nowrap" onClick={onClear}>
                    {t('serviceShow.clearFilters')}
                </button>
            )}
        </div>
    )
}
