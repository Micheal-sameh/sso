import { router } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import { UserProfileFields, UserAccessFields, UserAvatarField, useUserEditForm } from '@/features/users'
import AdminLayout from '@/shared/layouts/AdminLayout'
import FormActions from '@/shared/ui/FormActions'
import FormField from '@/shared/ui/FormField'
import type { Stage, User } from '@/types'

interface EditProps {
    viewedUser: User
    stages: Stage[]
}

export default function Edit({ viewedUser, stages }: EditProps) {
    const { t } = useTranslation(['admin', 'common'])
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

                    <UserAccessFields
                        stages={stages}
                        currentRole={viewedUser.role}
                        data={form.data}
                        errors={form.errors}
                        setData={(key, value) => form.setData(key, value)}
                    />

                    <FormActions
                        submitLabel={t('actions.saveChanges')}
                        processing={form.processing}
                        onCancel={() => router.visit(`/admin/users/${viewedUser.id}`)}
                    />
                </form>
            </div>
        </AdminLayout>
    )
}
