import { router, usePage } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import StageSelectField from '@/components/admin/StageSelectField'
import UserProfileFields from '@/components/admin/UserProfileFields'
import UserAvatarField from '@/components/admin/users/UserAvatarField'
import UserRoleField from '@/components/admin/users/UserRoleField'
import { useUserEditForm } from '@/components/admin/users/useUserEditForm'
import AdminLayout from '@/components/layouts/AdminLayout'
import FormField from '@/components/shared/FormField'
import type { SharedProps, Stage, User } from '@/types'

interface EditProps {
    viewedUser: User
    stages: Stage[]
}

export default function Edit({ viewedUser, stages }: EditProps) {
    const { t } = useTranslation(['admin', 'common'])
    const { auth } = usePage<SharedProps>().props
    const { form, submit } = useUserEditForm(viewedUser)

    return (
        <AdminLayout title={t('users.editTitle')}>
            <div className="ava-card p-4 max-w-560">
                <UserAvatarField
                    user={viewedUser}
                    error={form.errors.avatar}
                    onFileChange={(file) => form.setData('avatar', file)}
                />

                <form onSubmit={submit}>
                    <UserProfileFields data={form.data} errors={form.errors} setData={(key, value) => form.setData(key, value)} />

                    <FormField label={t('users.fields.membershipCode')} htmlFor="membership_code">
                        <input
                            id="membership_code"
                            className="form-control text-ava-muted text-uppercase"
                            value={viewedUser.membership_code}
                            readOnly
                        />
                        <p className="text-ava-muted text-tiny mt-1 mb-0">
                            {t('users.membershipCodeHelp')}
                        </p>
                    </FormField>

                    <StageSelectField
                        stages={stages}
                        value={form.data.stage_id}
                        error={form.errors.stage_id}
                        onChange={(value) => form.setData('stage_id', value)}
                    />

                    <UserRoleField
                        value={form.data.role}
                        currentRole={viewedUser.role}
                        canManageAdminAccess={auth.user?.can_manage_admin_access ?? false}
                        error={form.errors.role}
                        onChange={(value) => form.setData('role', value)}
                    />

                    <div className="d-flex gap-2">
                        <button type="submit" className="btn btn-primary" disabled={form.processing}>
                            {t('actions.saveChanges')}
                        </button>
                        <button
                            type="button"
                            className="btn btn-outline-primary"
                            onClick={() => router.visit(`/admin/users/${viewedUser.id}`)}
                        >
                            {t('common:actions.cancel')}
                        </button>
                    </div>
                </form>
            </div>
        </AdminLayout>
    )
}
