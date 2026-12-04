import { usePage } from '@inertiajs/react'
import StageSelectField from '@/components/admin/StageSelectField'
import UserRoleField from '@/components/admin/users/UserRoleField'
import type { SharedProps, Stage } from '@/types'

export interface UserAccessData {
    stage_id: string
    role: string
}

interface UserAccessFieldsProps {
    stages: Stage[]
    data: UserAccessData
    errors: Partial<Record<keyof UserAccessData, string>>
    setData: (key: keyof UserAccessData, value: string) => void
    /** The user's saved role; omit it when creating a user. */
    currentRole?: string
}

/** Stage and role inputs shared by the admin create and edit user forms. */
export default function UserAccessFields({ stages, data, errors, setData, currentRole }: UserAccessFieldsProps) {
    const { auth } = usePage<SharedProps>().props

    return (
        <>
            <StageSelectField stages={stages} value={data.stage_id} error={errors.stage_id} onChange={(value) => setData('stage_id', value)} />

            <UserRoleField
                value={data.role}
                currentRole={currentRole}
                canManageAdminAccess={auth.user?.can_manage_admin_access ?? false}
                error={errors.role}
                onChange={(value) => setData('role', value)}
            />
        </>
    )
}
