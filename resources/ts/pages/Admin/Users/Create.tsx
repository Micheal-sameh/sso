import { router } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import { PasswordInput } from '@/features/auth'
import { UserProfileFields, UserAccessFields, UserCreatePreview, useUserCreateForm } from '@/features/users'
import AdminLayout from '@/shared/layouts/AdminLayout'
import FormActions from '@/shared/ui/FormActions'
import FormSection from '@/shared/ui/FormSection'
import FormField from '@/shared/ui/FormField'
import type { Stage } from '@/types'

interface CreateProps {
    stages: Stage[]
}

export default function Create({ stages }: CreateProps) {
    const { t } = useTranslation(['admin', 'common'])
    const { form, submit } = useUserCreateForm(stages)

    return (
        <AdminLayout title={t('users.createTitle')} back={{ href: '/admin/users', label: t('users.backToUsers') }}>
            <div className="create-layout">
            <form onSubmit={submit} className="form-page">
                <FormSection title={t('users.form.details')}>
                    <UserProfileFields data={form.data} errors={form.errors} setData={(key, value) => form.setData(key, value)} />
                </FormSection>

                <FormSection title={t('users.form.access')}>
                    <FormField label={t('users.fields.membershipCode')} htmlFor="membership_code" error={form.errors.membership_code}>
                        <input
                            id="membership_code"
                            className="form-control text-uppercase font-monospace"
                            autoComplete="off"
                            spellCheck={false}
                            value={form.data.membership_code}
                            onChange={(e) => form.setData('membership_code', e.target.value)}
                        />
                    </FormField>

                    <UserAccessFields stages={stages} data={form.data} errors={form.errors} setData={(key, value) => form.setData(key, value)} />
                </FormSection>

                <FormSection title={t('users.form.password')}>
                    <FormField label={t('users.fields.password')} htmlFor="password" error={form.errors.password}>
                        <PasswordInput id="password" value={form.data.password} onChange={(value) => form.setData('password', value)} autoComplete="new-password" />
                    </FormField>

                    <FormField label={t('users.fields.confirmPassword')} htmlFor="password_confirmation">
                        <PasswordInput
                            id="password_confirmation"
                            value={form.data.password_confirmation}
                            onChange={(value) => form.setData('password_confirmation', value)}
                            autoComplete="new-password"
                        />
                    </FormField>
                </FormSection>

                <FormActions
                    submitLabel={t('users.createUser')}
                    processing={form.processing}
                    onCancel={() => router.visit('/admin/users')}
                />
            </form>
            <UserCreatePreview data={form.data} stages={stages} />
            </div>
        </AdminLayout>
    )
}
