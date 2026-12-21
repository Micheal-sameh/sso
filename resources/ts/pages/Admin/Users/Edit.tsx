import { router } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import { UserProfileFields, UserAccessFields, UserAvatarField, useUserEditForm } from '@/features/users'
import AdminLayout from '@/shared/layouts/AdminLayout'
import FormActions from '@/shared/ui/FormActions'
import FormSection from '@/shared/ui/FormSection'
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
        <AdminLayout
            title={t('users.editTitle')}
            back={{ href: `/admin/users/${viewedUser.id}`, label: t('users.backToUser', { name: viewedUser.name }) }}
        >
            <form onSubmit={submit} className="form-page">
                <FormSection title={t('users.form.photo')}>
                    <div className="form-span">
                        <UserAvatarField
                            user={viewedUser}
                            error={form.errors.avatar}
                            onFileChange={(file) => form.setData('avatar', file)}
                        />
                    </div>
                </FormSection>

                <FormSection title={t('users.form.details')}>
                    <UserProfileFields data={form.data} errors={form.errors} setData={(key, value) => form.setData(key, value)} />
                </FormSection>

                <FormSection title={t('users.form.access')}>
                    <FormField label={t('users.fields.membershipCode')} htmlFor="membership_code" help={t('users.membershipCodeHelp')}>
                        <input
                            id="membership_code"
                            className="form-control text-ava-muted text-uppercase"
                            value={viewedUser.membership_code}
                            readOnly
                        />
                    </FormField>

                    <UserAccessFields
                        stages={stages}
                        currentRole={viewedUser.role}
                        data={form.data}
                        errors={form.errors}
                        setData={(key, value) => form.setData(key, value)}
                    />
                </FormSection>

                <FormActions
                    submitLabel={t('actions.saveChanges')}
                    processing={form.processing}
                    onCancel={() => router.visit(`/admin/users/${viewedUser.id}`)}
                />
            </form>
        </AdminLayout>
    )
}
