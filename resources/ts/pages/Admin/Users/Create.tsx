import { router } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import { UserProfileFields, UserAccessFields, useUserCreateForm } from '@/features/users'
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
            <form onSubmit={submit} className="form-page">
                <FormSection title={t('users.form.details')}>
                    <UserProfileFields data={form.data} errors={form.errors} setData={(key, value) => form.setData(key, value)} />
                </FormSection>

                <FormSection title={t('users.form.access')}>
                    <FormField label={t('users.fields.membershipCode')} htmlFor="membership_code" error={form.errors.membership_code}>
                        <input
                            id="membership_code"
                            className="form-control text-uppercase"
                            value={form.data.membership_code}
                            onChange={(e) => form.setData('membership_code', e.target.value)}
                        />
                    </FormField>

                    <UserAccessFields stages={stages} data={form.data} errors={form.errors} setData={(key, value) => form.setData(key, value)} />
                </FormSection>

                <FormSection title={t('users.form.password')}>
                    <FormField label={t('users.fields.password')} htmlFor="password" error={form.errors.password}>
                        <input
                            id="password"
                            type="password"
                            className="form-control"
                            value={form.data.password}
                            onChange={(e) => form.setData('password', e.target.value)}
                        />
                    </FormField>

                    <FormField label={t('users.fields.confirmPassword')} htmlFor="password_confirmation">
                        <input
                            id="password_confirmation"
                            type="password"
                            className="form-control"
                            value={form.data.password_confirmation}
                            onChange={(e) => form.setData('password_confirmation', e.target.value)}
                        />
                    </FormField>
                </FormSection>

                <FormActions
                    submitLabel={t('users.createUser')}
                    processing={form.processing}
                    onCancel={() => router.visit('/admin/users')}
                />
            </form>
        </AdminLayout>
    )
}
