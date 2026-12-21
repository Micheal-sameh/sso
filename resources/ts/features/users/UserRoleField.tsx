import { useTranslation } from 'react-i18next'
import SegmentedField from '@/shared/ui/SegmentedField'

interface UserRoleFieldProps {
    value: string
    /** The user's saved role, always offered so the select can show it; omit it when creating a user. */
    currentRole?: string
    canManageAdminAccess: boolean
    error?: string
    onChange: (value: string) => void
}

/**
 * Without admin-access rights you may only edit plain users' roles and only
 * assign "user"; any other role is shown locked.
 */
export default function UserRoleField({ value, currentRole, canManageAdminAccess, error, onChange }: UserRoleFieldProps) {
    const { t } = useTranslation('admin')
    const creating = currentRole === undefined
    const roleLocked = !canManageAdminAccess && !creating && currentRole !== 'user'
    const offers = (role: string) => canManageAdminAccess || currentRole === role
    const help = roleLocked
        ? t('users.roleHelpCannotManageEdit')
        : creating && !canManageAdminAccess
          ? t('users.roleHelpCannotManageCreate')
          : t('users.roleHelpCanManage')

    const options = [
        { value: 'user', label: t('roles.user'), icon: 'bi-person' },
        ...(offers('secretary') ? [{ value: 'secretary', label: t('roles.secretary'), icon: 'bi-journal-text' }] : []),
        ...(offers('admin') ? [{ value: 'admin', label: t('roles.admin'), icon: 'bi-shield' }] : []),
        ...(offers('superadmin') ? [{ value: 'superadmin', label: t('roles.superadmin'), icon: 'bi-shield-check' }] : []),
    ]

    return (
        <SegmentedField
            className="form-span mb-4"
            legend={t('users.fields.role')}
            options={options}
            value={value}
            disabled={roleLocked}
            help={help}
            error={error}
            onChange={onChange}
        />
    )
}
