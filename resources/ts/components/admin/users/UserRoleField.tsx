import { useTranslation } from 'react-i18next'

interface UserRoleFieldProps {
    value: string
    /** The user's saved role; always offered so the select can show it. */
    currentRole: string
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
    const roleLocked = !canManageAdminAccess && currentRole !== 'user'
    const offers = (role: string) => canManageAdminAccess || currentRole === role

    return (
        <div className="mb-4">
            <label className="form-label" htmlFor="role">{t('users.fields.role')}</label>
            <select
                id="role"
                className="form-select"
                value={value}
                disabled={roleLocked}
                onChange={(e) => onChange(e.target.value)}
            >
                <option value="user">{t('roles.user')}</option>
                {offers('secretary') && <option value="secretary">{t('roles.secretary')}</option>}
                {offers('admin') && <option value="admin">{t('roles.admin')}</option>}
                {offers('superadmin') && <option value="superadmin">{t('roles.superadmin')}</option>}
            </select>
            <p className="text-ava-muted text-tiny mt-1 mb-0">
                {roleLocked ? t('users.roleHelpCannotManageEdit') : t('users.roleHelpCanManage')}
            </p>
            {error && <div className="text-danger small mt-1">{error}</div>}
        </div>
    )
}
